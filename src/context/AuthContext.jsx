import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createProfileRecord,
  getAllProfiles,
  getProfileByEmail,
  updateProfileRecord,
} from '../services/authDbService';
import {
  derivePasswordVerifier,
  generateSalt,
  normalizeEmail,
  verifyPassword,
} from '../utils/authCrypto';
import { migrateLegacyDataToProfileIfNeeded } from '../utils/storageScope';
import { INACTIVITY_TIMEOUT_MS } from '../utils/routeAccess';
const AUTH_CHANNEL_NAME = 'daygrid_auth_channel_v1';

const AuthContext = createContext(null);

function sanitizePublicProfile(record) {
  if (!record) return null;
  return {
    id: record.id,
    email: record.email,
    fullName: record.fullName,
    profession: record.profession,
    avatarDataUrl: record.avatarDataUrl || '',
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function AuthProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [hasProfiles, setHasProfiles] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [currentProfile, setCurrentProfile] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  const lastActivityRef = useRef(Date.now());
  const channelRef = useRef(null);

  const refreshProfilePresence = useCallback(async () => {
    try {
      const profiles = await getAllProfiles();
      setHasProfiles(profiles.length > 0);
      setStorageError('');
    } catch (err) {
      setStorageError(
        err?.message || 'Local browser storage (IndexedDB) is unavailable.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfilePresence();
  }, [refreshProfilePresence]);

  const broadcastAuthEvent = useCallback((type) => {
    try {
      channelRef.current?.postMessage({ type, timestamp: Date.now() });
    } catch {
      // Ignore BroadcastChannel errors
    }
  }, []);

  // Multi-tab coordination via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return undefined;
    const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channelRef.current = channel;

    channel.onmessage = (event) => {
      const { type } = event.data || {};
      if (type === 'LOCK') {
        setIsLocked(true);
      } else if (type === 'LOGOUT') {
        setCurrentProfile(null);
        setIsAuthenticated(false);
        setIsLocked(false);
      } else if (type === 'ACTIVITY') {
        lastActivityRef.current = Date.now();
      } else if (type === 'PROFILE_CREATED') {
        setHasProfiles(true);
      }
    };

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, []);

  const lockSession = useCallback(() => {
    setIsLocked((prev) => {
      if (!prev) broadcastAuthEvent('LOCK');
      return true;
    });
  }, [broadcastAuthEvent]);

  const logout = useCallback(() => {
    setCurrentProfile(null);
    setIsAuthenticated(false);
    setIsLocked(false);
    broadcastAuthEvent('LOGOUT');
  }, [broadcastAuthEvent]);

  // 30-minute inactivity lock
  useEffect(() => {
    if (!isAuthenticated || isLocked) return undefined;

    lastActivityRef.current = Date.now();
    let lastBroadcast = 0;

    const handleActivity = () => {
      const now = Date.now();
      lastActivityRef.current = now;
      if (now - lastBroadcast > 10000) {
        lastBroadcast = now;
        broadcastAuthEvent('ACTIVITY');
      }
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));

    const intervalId = setInterval(() => {
      if (Date.now() - lastActivityRef.current >= INACTIVITY_TIMEOUT_MS) {
        lockSession();
      }
    }, 15000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      clearInterval(intervalId);
    };
  }, [isAuthenticated, isLocked, lockSession, broadcastAuthEvent]);

  const registerAccount = async ({
    fullName,
    profession,
    email,
    password,
    avatarDataUrl = '',
  }) => {
    const salt = generateSalt(16);
    const verifier = await derivePasswordVerifier(password, salt);

    const created = await createProfileRecord({
      fullName,
      profession,
      email: normalizeEmail(email),
      avatarDataUrl,
      salt,
      verifier,
    });

    migrateLegacyDataToProfileIfNeeded(created.id);
    setHasProfiles(true);
    setCurrentProfile(sanitizePublicProfile(created));
    setIsAuthenticated(true);
    setIsLocked(false);
    lastActivityRef.current = Date.now();
    broadcastAuthEvent('PROFILE_CREATED');
    return sanitizePublicProfile(created);
  };

  const login = async ({ email, password }) => {
    const record = await getProfileByEmail(email);
    if (!record) {
      throw new Error('Invalid email or password.');
    }

    const isValid = await verifyPassword(password, record.salt, record.verifier);
    if (!isValid) {
      throw new Error('Invalid email or password.');
    }

    migrateLegacyDataToProfileIfNeeded(record.id);
    setCurrentProfile(sanitizePublicProfile(record));
    setIsAuthenticated(true);
    setIsLocked(false);
    lastActivityRef.current = Date.now();
    return sanitizePublicProfile(record);
  };

  const unlockSession = async (password) => {
    if (!currentProfile?.email) {
      throw new Error('Session expired. Please log in again.');
    }
    const record = await getProfileByEmail(currentProfile.email);
    if (!record) {
      logout();
      throw new Error('Profile no longer exists.');
    }
    const isValid = await verifyPassword(password, record.salt, record.verifier);
    if (!isValid) {
      throw new Error('Incorrect password.');
    }
    setIsLocked(false);
    lastActivityRef.current = Date.now();
  };

  const updateProfileDetails = async ({ fullName, profession, avatarDataUrl }) => {
    if (!currentProfile?.id) throw new Error('Not authenticated.');
    const updated = await updateProfileRecord(currentProfile.id, {
      fullName: String(fullName || '').trim(),
      profession: String(profession || '').trim(),
      avatarDataUrl: avatarDataUrl ?? currentProfile.avatarDataUrl,
    });
    const publicProfile = sanitizePublicProfile(updated);
    setCurrentProfile(publicProfile);
    return publicProfile;
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    if (!currentProfile?.email) throw new Error('Not authenticated.');
    const record = await getProfileByEmail(currentProfile.email);
    if (!record) throw new Error('Profile not found.');

    const isValid = await verifyPassword(
      currentPassword,
      record.salt,
      record.verifier
    );
    if (!isValid) {
      throw new Error('Current password is incorrect.');
    }

    const nextSalt = generateSalt(16);
    const nextVerifier = await derivePasswordVerifier(newPassword, nextSalt);
    await updateProfileRecord(record.id, {
      salt: nextSalt,
      verifier: nextVerifier,
    });
  };

  const value = useMemo(
    () => ({
      loading,
      hasProfiles,
      storageError,
      currentProfile,
      isAuthenticated,
      isLocked,
      registerAccount,
      login,
      unlockSession,
      lockSession,
      logout,
      updateProfileDetails,
      changePassword,
    }),
    [
      loading,
      hasProfiles,
      storageError,
      currentProfile,
      isAuthenticated,
      isLocked,
      lockSession,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
