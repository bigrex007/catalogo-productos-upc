import type { UserRole } from '../users/entities/user.entity';

/**
 * Users the brief requires after the initial load (HU-01 #6, HU-03).
 * Passwords are kept in plain text on purpose: support must be able to read a
 * forgotten password from the database (documented as a risk in the README).
 */
export const INITIAL_USERS: ReadonlyArray<{
  username: string;
  password: string;
  role: UserRole;
}> = [
  { username: 'admin@prueba.local', password: 'Admin123!', role: 'admin' },
  {
    username: 'manager@prueba.local',
    password: 'Manager123!',
    role: 'manager',
  },
];
