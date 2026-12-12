import React, { useState, useEffect, useRef } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import TextField from '@mui/material/TextField';
import { Typography } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import Table from './table/Table';
import Settings from './Settings';
import { splitBill, formatNumber } from '../utils/calculations';
import {
  MAX_APPLIANCE_USERS,
  getNextUserName,
  loadLocalUsers,
  mergeSavedUsersWithReadings,
  saveLocalUsers,
} from '../utils/userHelpers';
import {
  loadUserSettings,
  saveUserSettings,
  signInWithGoogle,
  signOutUser,
  subscribeToAuthChanges,
} from '../services/userSettingsService';

const rowHeadings = ['Name', 'Appliance', 'Common', 'Total'];

const tariffHeadings = ['Slab', 'Units', 'Rate', 'Tariff'];

const formatAuthError = (error) => {
  if (!error) return null;
  if (error.code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing.';
  }
  if (error.code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized for Google sign-in in Firebase Auth.';
  }
  return error.message || 'Authentication failed. Please try again.';
};

const Home = () => {
  // --- State ---
  const [users, setUsers] = useState(() => loadLocalUsers());
  const usersRef = useRef(users);

  const [totalUnits, setTotalUnits] = useState('');
  const [totalCharges, setTotalCharges] = useState('');
  const [totalPersons, setTotalPersons] = useState('4');

  const [rows, setRows] = useState(null);
  const [tariffRows, setTariffRows] = useState(null);
  const [summary, setSummary] = useState(null);

  const [showSettings, setShowSettings] = useState(false);

  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authActionLoading, setAuthActionLoading] = useState(false);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    usersRef.current = users;
  }, [users]);

  useEffect(() => {
    let active = true;

    const unsubscribe = subscribeToAuthChanges(async (firebaseUser) => {
      if (!active) return;

      setAuthUser(firebaseUser);
      setAuthError(null);

      if (!firebaseUser) {
        setAuthLoading(false);
        return;
      }

      try {
        const savedUsers = await loadUserSettings(firebaseUser.uid);
        if (!active) return;

        if (savedUsers && savedUsers.length > 0) {
          const merged = mergeSavedUsersWithReadings(savedUsers, usersRef.current);
          setUsers(merged);
          saveLocalUsers(merged);
        } else {
          await saveUserSettings(firebaseUser.uid, usersRef.current);
        }
      } catch (error) {
        if (active) {
          setAuthError(error?.message || 'Failed to load saved usernames from your account.');
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // --- Handlers ---
  const handleAddUser = () => {
    if (users.length >= MAX_APPLIANCE_USERS) return;
    setUsers((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: getNextUserName(prev.map((u) => u.name)),
        units: '',
      },
    ]);
  };

  const handleRemoveUser = (id) => {
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  const handleUserUnitsChange = (id, value) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, units: value } : u)));
  };

  const handleGoogleSignIn = async () => {
    setAuthActionLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      setAuthError(formatAuthError(error));
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthActionLoading(true);
    setAuthError(null);
    try {
      await signOutUser();
    } catch (error) {
      setAuthError(formatAuthError(error));
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handleSaveUsers = async (updatedUsers) => {
    if (!authUser) {
      throw new Error('Please sign in with Google to save usernames.');
    }

    await saveUserSettings(authUser.uid, updatedUsers);
    const merged = mergeSavedUsersWithReadings(updatedUsers, usersRef.current);
    setUsers(merged);
    saveLocalUsers(merged);
  };

  const handleClickCalculate = (e) => {
    e.preventDefault();
    const result = splitBill(totalUnits, totalCharges, users, totalPersons);
    setRows(result.userRows);
    setTariffRows(result.tariffBreakDown);
    setSummary(result.summary);
  };

  const handleClear = () => {
    setRows(null);
    setTariffRows(null);
    setSummary(null);
  };

  const personsNumber = parseInt(totalPersons, 10) || 0;
  const hasPersonsMismatch = personsNumber >= 1 && users.length > personsNumber;

  // --- Render ---
  if (showSettings) {
    return (
      <Settings
        users={users}
        authUser={authUser}
        authLoading={authLoading}
        authActionLoading={authActionLoading}
        authError={authError}
        onSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
        onSave={handleSaveUsers}
        onClose={() => setShowSettings(false)}
      />
    );
  }

  return (
    <>
      <Box
        component="form"
        noValidate
        sx={{ bgcolor: '#fff', padding: '0.5em', borderRadius: '10px' }}
        autoComplete="off"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h4" color="#6e6e6e">
            Utility Bill Splitter
          </Typography>
          <IconButton aria-label="Open settings" onClick={() => setShowSettings(true)}>
            <SettingsIcon />
          </IconButton>
        </div>

        {authError && (
          <Alert severity="error" sx={{ my: 1 }} onClose={() => setAuthError(null)}>
            {authError}
          </Alert>
        )}

        <TextField
          label="Total units"
          variant="outlined"
          fullWidth
          autoFocus
          type="number"
          value={totalUnits}
          onChange={(e) => setTotalUnits(e.target.value)}
          sx={{ my: 1 }}
        />
        <TextField
          label="Total charges"
          variant="outlined"
          fullWidth
          type="number"
          value={totalCharges}
          onChange={(e) => setTotalCharges(e.target.value)}
          sx={{ my: 1 }}
        />

        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <TextField
            label="Total persons"
            variant="outlined"
            type="number"
            value={totalPersons}
            onChange={(e) => setTotalPersons(e.target.value)}
            inputProps={{ min: 1, step: 1 }}
            helperText={
              hasPersonsMismatch
                ? `You have ${users.length} users with appliance readings, but only ${personsNumber} total persons.`
                : 'People in the household the bill is shared among'
            }
            error={hasPersonsMismatch}
            sx={{ flexGrow: 1 }}
          />
        </Box>

        <Typography variant="h6" color="#6e6e6e" sx={{ mt: 2, mb: 1, width: 'fit-content' }}>
          Personal appliance readings (units)
        </Typography>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: '16px',
            justifyContent: 'space-between',
          }}
        >
          {users.map((user) => (
            <Box
              key={user.id}
              sx={{ display: 'flex', alignItems: 'center', my: 1, flexGrow: 1, minWidth: '180px' }}
            >
              <TextField
                label={user.name}
                variant="outlined"
                type="number"
                value={user.units}
                onChange={(e) => handleUserUnitsChange(user.id, e.target.value)}
                fullWidth
              />
              <IconButton size="small" onClick={() => handleRemoveUser(user.id)}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          ))}
        </div>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, my: 2 }}>
          <Button
            type="button"
            onClick={handleAddUser}
            variant="outlined"
            startIcon={<PersonAddIcon />}
            disabled={users.length >= MAX_APPLIANCE_USERS}
          >
            Add user
          </Button>
          <Button type="submit" onClick={handleClickCalculate} variant="contained">
            Calculate
          </Button>
          {rows && (
            <Button onClick={handleClear} color="error" variant="outlined">
              Clear
            </Button>
          )}
        </Box>

        {summary && (
          <Box
            sx={{
              mt: 2,
              p: 2,
              bgcolor: '#f5f5f5',
              border: '1px solid #e0e0e0',
              borderRadius: '10px',
            }}
          >
            <Typography variant="h6" color="#6e6e6e" gutterBottom>
              How the bill is calculated
            </Typography>
            <Box
              component="ol"
              sx={{ m: 0, pl: 3, display: 'flex', flexDirection: 'column', gap: 1 }}
            >
              <Typography component="li" variant="body1">
                <strong>Appliance units:</strong> all personal appliance readings are added up
                {summary.totalApplianceUnits > 0
                  ? ` (${formatNumber(summary.totalApplianceUnits)} units)`
                  : ''}
                .
              </Typography>
              <Typography component="li" variant="body1">
                <strong>Appliance tariff:</strong> those units are priced slab-wise, starting from
                the highest slab, to get the part of the bill caused by personal appliances{' '}
                {summary.applianceTariff > 0 ? ` (${formatNumber(summary.applianceTariff)})` : ''}.
              </Typography>
              <Typography component="li" variant="body1">
                <strong>Common charges:</strong> the rest of the bill (total charges &minus;
                appliance tariff){' '}
                {summary.commonTariff > 0 ? ` (${formatNumber(summary.commonTariff)})` : ''} is
                split equally among {summary.persons} people, so each pays{' '}
                {formatNumber(summary.commonPerPerson)}.
              </Typography>
              <Typography component="li" variant="body1">
                <strong>Per person:</strong> each person pays their equal common share plus their
                share of the appliance tariff, in proportion to their appliance units. People
                without a personal appliance pay only their common share.
              </Typography>
            </Box>
          </Box>
        )}
        <br />
        {tariffRows && (
          <>
            <Typography variant="h5" color="#6e6e6e">
              Slab wise tariff break-down.
            </Typography>
            <Table rows={tariffRows} rowHeadings={tariffHeadings} />
          </>
        )}
        <br />
        {rows && (
          <>
            <Typography variant="h5" color="#6e6e6e">
              Person wise tariff break-down
            </Typography>
            <Table rows={rows} rowHeadings={rowHeadings} />
          </>
        )}
      </Box>
    </>
  );
};

export default Home;
