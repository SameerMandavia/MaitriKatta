import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const AuthContext = createContext(null);
const HINT_KEY = 'mk_logged_in';

/** Scripts cannot see the session cookie. This hint saves asking the server about every visitor. */
function mayBeLoggedIn() {
  try {
    return localStorage.getItem(HINT_KEY) === '1';
  } catch {
    return true;
  }
}

function saveHint(loggedIn) {
  try {
    if (loggedIn) localStorage.setItem(HINT_KEY, '1');
    else localStorage.removeItem(HINT_KEY);
  } catch {
    // Storage is blocked: the server is asked on each visit
  }
}

export function AuthProvider({ children }) {
  // undefined until the server has answered, null when logged out
  const [user, setUserState] = useState(() => (mayBeLoggedIn() ? undefined : null));

  const [failure, setFailure] = useState(null);

  const setUser = useCallback((next) => {
    setFailure(null);
    saveHint(Boolean(next));
    setUserState(next);
  }, []);

  useEffect(() => {
    if (user !== undefined) return;
    api.get('/api/auth/me').then(setUser, (error) => {
      // Keeps the hint when the server could not be reached, so that the next visit asks again
      if (error.status === 401) setUser(null);
      else {
        setFailure(error.message);
        setUserState(null);
      }
    });
  }, [user, setUser]);

  const auth = useMemo(
    () => ({
      user,
      /** Why it is not known who is logged in, such as no connection. */
      failure,
      tryAgain: () => { setFailure(null); setUserState(undefined); },
      logIn: async (login, password, code) => setUser(await api.post('/api/auth/login', { login, password, code })),
      signUp: async (details) => setUser(await api.post('/api/auth/register', details)),
      resetPassword: async (details) => setUser(await api.post('/api/auth/password-reset', details)),
      logOut: async () => {
        try {
          await api.post('/api/auth/logout');
          setUser(null);
        } catch {
          // Only the server can end the session, so stay logged in rather than pretend
        }
      },
      /** For when the user changed their own details. */
      userChanged: setUser,
      /** For when the server says that the session has ended. */
      sessionEnded: () => setUser(null),
    }),
    [user, failure, setUser],
  );
  return <AuthContext value={auth}>{children}</AuthContext>;
}

/** `user` is undefined while unknown and null when logged out. */
export function useAuth() {
  return useContext(AuthContext);
}
