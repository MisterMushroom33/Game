const API_BASE_URL = 'http://localhost:8000/api';

async function apiRequest(endpoint, options = {}, retry = true) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    const accessToken = localStorage.getItem('access_token');

    if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });

    if (
        response.status === 401 &&
        retry &&
        endpoint !== '/users/login/' &&
        endpoint !== '/users/register/'
    ) {
        const refreshed = await refreshAccessToken();

        if (refreshed) {
            return apiRequest(endpoint, options, false);
        }
    }

    if (!response.ok) {
        const error = await response.json();
        throw error;
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

async function loginUser(username, password) {
    const data = await apiRequest('/users/login/', {
        method: 'POST',
        body: JSON.stringify({
            username,
            password
        })
    });

    localStorage.setItem('access_token', data.access);
    localStorage.setItem('refresh_token', data.refresh);

    return data;
}

async function registerUser(username, email, password) {
    return apiRequest('/users/register/', {
        method: 'POST',
        body: JSON.stringify({
            username,
            email,
            password
        })
    });
}

function logoutUser() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
}

function isAuthenticated() {
    return Boolean(localStorage.getItem('access_token'));
}

async function getUserProfile() {
    return apiRequest('/users/profile/');
}

async function refreshAccessToken() {
    const refreshToken = localStorage.getItem('refresh_token');

    if (!refreshToken) {
        return false;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/users/token/refresh/`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    refresh: refreshToken
                })
            }
        );

        if (!response.ok) {
            logoutUser();
            return false;
        }

        const data = await response.json();

        localStorage.setItem('access_token', data.access);

        if (data.refresh) {
            localStorage.setItem('refresh_token', data.refresh);
        }

        return true;

    } catch (error) {
        console.error('Ошибка обновления токена:', error);
        return false;
    }
}

async function saveGameSession(gameData) {
    return apiRequest('/game/sessions/', {
        method: 'POST',
        body: JSON.stringify(gameData)
    });
}

async function getAchievements() {
    return apiRequest('/game/achievements/');
}

async function getMyAchievements() {
    return apiRequest('/game/my-achievements/');
}

async function getLeaderboard(level = 'easy') {
    return apiRequest(
        `/game/leaderboard/?level=${encodeURIComponent(level)}&ordering=rank,-score`
    );
}

async function getMyDailyTasks() {
    return apiRequest('/game/my-daily-tasks/');
}

async function getPublicProfile(username) {
    return apiRequest(
        `/users/profile/${encodeURIComponent(username)}/`
    );
}