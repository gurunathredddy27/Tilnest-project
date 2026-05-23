export const users: User[] = [
  {
    email: "master@gmail.com",
    password: "master123",
    role: "MASTER",
    loginAttempts: 0,
    lockUntil: null,
    resetToken: null,
    tokenExpiry: null,
  },
  {
    email: "client@gmail.com",
    password: "client123",
    role: "CLIENT",
    loginAttempts: 0,
    lockUntil: null,
    resetToken: null,
    tokenExpiry: null,
  },
  {
    email: "employee@gmail.com",
    password: "emp123",
    role: "EMPLOYEE",
    loginAttempts: 0,
    lockUntil: null,
    resetToken: null,
    tokenExpiry: null,




    
  },
];

export type User = {
  email: string;
  password: string;
  role: string;
  loginAttempts: number;
  lockUntil: number | null;

  // ✅ ADD THESE
  resetToken: string | null;
  tokenExpiry: number | null;
};