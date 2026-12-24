/** Salted PBKDF2 hash of the master-control password. Empty = nobody can unlock it.
 *  Set it with `npm run master-password` (the password itself is never stored). */
export const MASTER = { salt: '887dc466bd06def4b3c183c71cd7b86b', hash: '43930e7f7faf14ad20f5a2f96e27a03d99841648acee4f3e73ef792a6e0f40a6', iterations: 150000 };
