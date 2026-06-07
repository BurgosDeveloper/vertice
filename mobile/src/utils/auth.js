import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'user_jwt_token';
const USER_KEY = 'user_session_data';

export const saveSession = async (token, userData) => {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(userData));
  } catch (error) {
    console.error('Error al guardar la sesión en SecureStore:', error);
  }
};

export const getSession = async () => {
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    const userString = await SecureStore.getItemAsync(USER_KEY);
    return {
      token,
      user: userString ? JSON.parse(userString) : null
    };
  } catch (error) {
    console.error('Error al recuperar la sesión de SecureStore:', error);
    return { token: null, user: null };
  }
};

export const clearSession = async () => {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  } catch (error) {
    console.error('Error al limpiar la sesión de SecureStore:', error);
  }
};
