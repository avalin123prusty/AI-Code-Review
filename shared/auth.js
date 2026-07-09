export function registerUser(users, username, password) {
  const normalizedUsername = username.trim();
  if (!normalizedUsername || !password.trim()) {
    throw new Error('Username and password are required.');
  }

  const existing = users.find((user) => user.username === normalizedUsername);
  if (existing) {
    throw new Error('Username already exists.');
  }

  const user = {
    id: Date.now().toString(),
    username: normalizedUsername,
    password: password.trim()
  };

  users.push(user);
  return { id: user.id, username: user.username };
}

export function authenticateUser(users, username, password) {
  const normalizedUsername = username.trim();
  const user = users.find((entry) => entry.username === normalizedUsername && entry.password === password.trim());
  if (!user) {
    return null;
  }

  return { id: user.id, username: user.username };
}
