// Runs once, on the first start with an empty data volume, as the root user
// (MONGO_INITDB_ROOT_USERNAME). Creates the database user Meteor connects with.
// Credentials come from the container environment (see .env.example).
const dbName = process.env.MONGO_DB_NAME;

db.getSiblingDB(dbName).createUser({
  user: process.env.MONGO_APP_USERNAME,
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [{ role: 'readWrite', db: dbName }],
});
