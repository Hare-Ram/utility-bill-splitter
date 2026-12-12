import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import GoogleIcon from '@mui/icons-material/Google';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { MAX_APPLIANCE_USERS, MAX_USERNAME_LENGTH, getNextUserName } from '../utils/userHelpers';

const Settings = ({
  users,
  authUser,
  authLoading,
  authActionLoading,
  authError,
  onSignIn,
  onSignOut,
  onSave,
  onClose,
}) => {
  const [prevUsers, setPrevUsers] = useState(users);
  const [draftUsers, setDraftUsers] = useState(() => users.map((u) => ({ ...u })));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (users !== prevUsers) {
    setPrevUsers(users);
    setDraftUsers(users.map((u) => ({ ...u })));
  }

  const handleNameChange = (id, value) => {
    setSaveError(null);
    setSaveSuccess(false);
    setDraftUsers((prev) => prev.map((user) => (user.id === id ? { ...user, name: value } : user)));
  };

  const handleAddDraftUser = () => {
    if (draftUsers.length >= MAX_APPLIANCE_USERS) return;
    setSaveError(null);
    setSaveSuccess(false);
    setDraftUsers((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: getNextUserName(prev.map((u) => u.name)),
        units: '',
      },
    ]);
  };

  const handleRemoveDraftUser = (id) => {
    if (draftUsers.length <= 1) return;
    setSaveError(null);
    setSaveSuccess(false);
    setDraftUsers((prev) => prev.filter((user) => user.id !== id));
  };

  const getValidationError = (name) => {
    const trimmed = String(name || '').trim();
    if (!trimmed) return 'Username cannot be empty';
    if (trimmed.length > MAX_USERNAME_LENGTH) {
      return `Maximum ${MAX_USERNAME_LENGTH} characters`;
    }
    return '';
  };

  const hasInvalidNames = draftUsers.some((user) => Boolean(getValidationError(user.name)));
  const canAddMore = draftUsers.length < MAX_APPLIANCE_USERS;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!authUser || hasInvalidNames || saving) return;

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const sanitized = draftUsers.map((user) => ({
        ...user,
        name: user.name.trim(),
      }));
      await onSave(sanitized);
      setSaveSuccess(true);
    } catch (error) {
      setSaveError(error?.message || 'Failed to save usernames.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      sx={{
        bgcolor: '#fff',
        padding: '0.5em',
        borderRadius: '10px',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
      autoComplete="off"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h4" color="#6e6e6e">
          Settings
        </Typography>
        <IconButton aria-label="Close settings" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </div>

      <Box
        sx={{
          p: 2,
          bgcolor: '#f8f9fa',
          border: '1px solid #e0e0e0',
          borderRadius: '8px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        {authLoading ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <CircularProgress size={20} />
            <Typography variant="body2" color="text.secondary">
              Checking Google sign-in status...
            </Typography>
          </Box>
        ) : authUser ? (
          <>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar
                src={authUser.photoURL || undefined}
                alt={authUser.displayName || 'Google user'}
                sx={{ width: 36, height: 36 }}
              >
                {(authUser.displayName || authUser.email || 'U').charAt(0).toUpperCase()}
              </Avatar>
              <Box>
                <Typography variant="subtitle2">
                  {authUser.displayName || 'Signed-in user'}
                </Typography>
                {authUser.email && (
                  <Typography variant="caption" color="text.secondary">
                    {authUser.email}
                  </Typography>
                )}
              </Box>
            </Box>
            <Button
              type="button"
              variant="outlined"
              size="small"
              startIcon={<LogoutIcon />}
              onClick={onSignOut}
              disabled={authActionLoading || saving}
            >
              Sign out
            </Button>
          </>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ flex: '1 1 240px' }}>
              Sign in with Google to save username modifications and additions to your account.
            </Typography>
            <Button
              type="button"
              variant="contained"
              startIcon={
                authActionLoading ? <CircularProgress size={16} color="inherit" /> : <GoogleIcon />
              }
              onClick={onSignIn}
              disabled={authActionLoading}
            >
              Sign in with Google
            </Button>
          </>
        )}
      </Box>

      {authError && <Alert severity="error">{authError}</Alert>}
      {saveError && <Alert severity="error">{saveError}</Alert>}
      {saveSuccess && <Alert severity="success">Usernames saved to your Google account.</Alert>}

      <Box>
        <Typography variant="h6" sx={{ color: '#6e6e6e', mb: 1 }}>
          Manage Usernames
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Modify existing usernames, add new users, or remove users before saving.
        </Typography>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: '16px',
            justifyContent: 'space-between',
          }}
        >
          {draftUsers.map((user, index) => {
            const fieldError = getValidationError(user.name);
            return (
              <Box
                key={user.id}
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  my: 1,
                  flexGrow: 1,
                  minWidth: '200px',
                }}
              >
                <TextField
                  label={`User ${index + 1}`}
                  variant="outlined"
                  type="text"
                  value={user.name}
                  onChange={(e) => handleNameChange(user.id, e.target.value)}
                  error={Boolean(fieldError)}
                  helperText={fieldError || ' '}
                  inputProps={{ maxLength: MAX_USERNAME_LENGTH }}
                  fullWidth
                />
                <IconButton
                  size="small"
                  aria-label={`Remove ${user.name || `User ${index + 1}`}`}
                  onClick={() => handleRemoveDraftUser(user.id)}
                  disabled={draftUsers.length <= 1 || saving}
                  sx={{ mt: 1, ml: 0.5 }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            );
          })}
        </div>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <Button
          type="button"
          variant="outlined"
          startIcon={<PersonAddIcon />}
          onClick={handleAddDraftUser}
          disabled={!canAddMore || saving}
        >
          Add user
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={
            !authUser || authLoading || saving || hasInvalidNames || draftUsers.length === 0
          }
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </Box>

      {!authLoading && !authUser && (
        <Alert severity="info">
          Sign in with Google above to enable saving your username changes.
        </Alert>
      )}
    </Box>
  );
};

export default Settings;
