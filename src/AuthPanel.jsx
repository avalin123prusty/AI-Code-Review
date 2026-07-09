import { useState } from 'react';

function AuthPanel({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await response.json();
    if (data.success) {
      onAuthenticated(data.user);
      setMessage(`${mode === 'login' ? 'Signed in' : 'Registered'} successfully.`);
      return;
    }
    setMessage(data.error || 'Authentication failed.');
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <label>
        <span>Authentication mode</span>
        <select value={mode} onChange={(event) => setMode(event.target.value)}>
          <option value="login">Login</option>
          <option value="register">Register</option>
        </select>
      </label>
      <label>
        <span>Username</span>
        <input value={username} onChange={(event) => setUsername(event.target.value)} />
      </label>
      <label>
        <span>Password</span>
        <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
      </label>
      <button type="submit">{mode === 'login' ? 'Login' : 'Register'}</button>
      {message ? <p>{message}</p> : null}
    </form>
  );
}

export default AuthPanel;
