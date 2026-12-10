// Used only by `ng serve --configuration local` — points at the API on this machine.
export const environment = {
  production: false,
  // Google sign-in for teachers (public ID, not a secret). Empty = button hidden.
  googleClientId: '688518323489-8nfh7cfk591pi13ho0rp5erajl1cngt5.apps.googleusercontent.com',
  apiUrl: 'http://localhost:3000/api'
};
