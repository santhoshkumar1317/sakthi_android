/**
 * Shared validation utilities for Sakthi App
 */

export const validateName = (name: string): string | null => {
  if (!name || name.trim().length === 0) {
    return 'Name is required';
  }
  if (name.trim().length < 2) {
    return 'Name must be at least 2 characters';
  }
  if (name.trim().length > 32) {
    return 'Name cannot exceed 32 characters';
  }
  if (/[0-9]/.test(name)) {
    return 'Name should not include numbers';
  }
  return null;
};

export const validatePhone = (phone: string): string | null => {
  if (!phone || phone.trim().length === 0) return 'Phone number is required';
  
  // Clean: remove everything except digits
  const cleanPhone = phone.replace(/[^\d]/g, '');
  
  // Expect 10 to 15 digits
  if (cleanPhone.length < 10 || cleanPhone.length > 15) {
    return 'Please enter a valid phone number (10-15 digits)';
  }
  return null;
};

export const validateDOB = (year: string, month: string, day: string): string | null => {
  if (!year || !month || !day || year.trim() === '' || month.trim() === '' || day.trim() === '') {
    return 'Please enter a complete date of birth';
  }
  
  const y = parseInt(year, 10);
  const m = parseInt(month, 10);
  const d = parseInt(day, 10);
  
  if (isNaN(y) || isNaN(m) || isNaN(d)) return 'Invalid date format';
  
  const birthDate = new Date(y, m - 1, d);
  const today = new Date();
  
  if (isNaN(birthDate.getTime())) return 'Please enter a valid date';
  if (birthDate > today) return 'Birth date cannot be in the future';
  
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  if (age < 12) return 'Minimum age is 12 years';
  if (age > 100) return 'Please check the birth year (unrealistic age)';
  
  return null;
};

export const validateHeight = (height: string): string | null => {
  if (!height || height.trim().length === 0) return 'Height is required';
  const h = parseFloat(height);
  if (isNaN(h) || h < 50 || h > 244) {
    return 'Height must be between 50 and 244 cm (max 8 ft)';
  }
  return null;
};

export const validateWeight = (weight: string): string | null => {
  if (!weight || weight.trim().length === 0) return 'Weight is required';
  const w = parseFloat(weight);
  if (isNaN(w) || w < 20 || w > 999) {
    return 'Weight must be between 20 and 999 kg (max 3 digits)';
  }
  return null;
};

export const validateCycleLength = (length: string): string | null => {
  if (!length || length.trim().length === 0) return 'Cycle length is required';
  const cl = parseInt(length, 10);
  if (isNaN(cl) || cl < 21 || cl > 45) {
    return 'Cycle length typically ranges from 21 to 45 days';
  }
  return null;
};

export const validatePeriodLength = (length: string): string | null => {
  if (!length || length.trim().length === 0) return 'Period length is required';
  const pl = parseInt(length, 10);
  if (isNaN(pl) || pl < 1 || pl > 15) {
    return 'Period length typically ranges from 1 to 15 days';
  }
  return null;
};
