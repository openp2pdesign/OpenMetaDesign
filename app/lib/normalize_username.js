// Usernames are stored in lowercase and without spaces. useraccounts did
// this with its lowercaseUsername option, which crashes the forms on
// useraccounts:core 1.17 (it reassigns const variables), so the app does it:
// in the sign-up and sign-in fields (lib/accounts.js), in userExists
// (lib/methods.js) and when an account is created (server/accounts.js).
export function normalizeUsername(value) {
    return typeof value === 'string' ? value.toLowerCase().replace(/\s+/gm, '') : value;
}
