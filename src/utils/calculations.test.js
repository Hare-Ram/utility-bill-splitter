import { calculateTariff, splitBill } from './calculations';

describe('Bill Splitting Logic', () => {
  const tariffs = [
    { start: 800, perUnitTariff: 9.5 },
    { start: 400, end: 800, perUnitTariff: 9 },
    { start: 300, end: 400, perUnitTariff: 8.5 },
    { start: 200, end: 300, perUnitTariff: 7.2 },
    { start: 0, end: 200, perUnitTariff: 5 },
  ];

  test('calculateTariff handles multiple slabs correctly', () => {
    // Total 1000 units. 
    // 0-200: 200 * 5 = 1000
    // 200-300: 100 * 7.2 = 720
    // 300-400: 100 * 8.5 = 850
    // 400-800: 400 * 9 = 3600
    // 800-1000: 200 * 9.5 = 1900
    // Total = 1000 + 720 + 850 + 3600 + 1900 = 8070
    const result = calculateTariff(1000, 1000);
    expect(result.totalTariff).toBe(8070);
    expect(result.tariffBreakDown).toHaveLength(6); // 5 slabs + Total
    expect(result.tariffBreakDown[5]).toEqual({
      Slab: 'Total',
      Units: 1000,
      Rate: '-',
      Tariff: 8070
    });
  });

  test('splitBill correctly divides common charges and appliance costs', () => {
    // 2 users, 100 units total.
    // User 1: 60 units
    // User 2: 40 units
    // Total units: 100
    // Total charges: 500
    // Slabs (simplified for this test): 0-100 at 5 rate
    // Total Tariff = 100 * 5 = 500
    // Total Appliance Tariff = 500
    // Common Tariff = 500 - 500 = 0
    // Common Per Person = 0 / 2 = 0
    
    // User 1 Appliance: 60 * (500/100) = 300
    // User 2 Appliance: 40 * (500/100) = 200
    
    // Total for User 1: 300 + 0 = 300
    // Total for User 2: 200 + 0 = 200

    const users = [
      { name: 'User 1', units: 60 },
      { name: 'User 2', units: 40 }
    ];

    const result = splitBill(100, 500, users, 2);

    expect(result.summary.totalApplianceUnits).toBe(100);
    expect(result.summary.applianceTariff).toBe(500);
    expect(result.summary.commonTariff).toBe(0);
    
    expect(result.userRows).toContainEqual({
      Name: 'User 1',
      Appliance: 300,
      Common: 0,
      Total: 300
    });
    expect(result.userRows).toContainEqual({
      Name: 'User 2',
      Appliance: 200,
      Common: 0,
      Total: 200
    });
  });

  test('splitBill handles users with 0 units', () => {
    // 2 users, 100 units total.
    // User 1: 100 units
    // User 2: 0 units
    // Total units: 100
    // Total charges: 500
    // Slabs: 0-100 at 5 rate
    // Total Tariff = 500
    // Total Appliance Tariff = 500
    // Common Tariff = 0
    // Common Per Person = 0

    // User 1 Appliance: 100 * (500/100) = 500
    // User 2 Appliance: 0 * (500/100) = 0
    
    const users = [
      { name: 'User 1', units: 100 },
      { name: 'User 2', units: 0 }
    ];

    const result = splitBill(100, 500, users, 2);

    expect(result.userRows).toContainEqual({
      Name: 'User 1',
      Appliance: 500,
      Common: 0,
      Total: 500
    });
    expect(result.userRows).toContainEqual({
      Name: 'User 2',
      Appliance: 0,
      Common: 0,
      Total: 0
    });
  });
});
