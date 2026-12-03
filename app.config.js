// Extends app.json. EXPO_BASE_URL is set when the web version is built for
// GitHub Pages, where the app lives under https://<user>.github.io/todo-app/.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.EXPO_BASE_URL ? { baseUrl: process.env.EXPO_BASE_URL } : null),
  },
});
