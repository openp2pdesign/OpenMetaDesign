db = db.getSiblingDB('admin');
db.auth(
  process.env.MONGO_INITDB_ROOT_USERNAME,
  process.env.MONGO_INITDB_ROOT_PASSWORD
);

const dbName = process.env.MONGO_DB_NAME || 'meteor';
db = db.getSiblingDB(dbName);

db.createUser({
  user: process.env.MONGO_APP_USERNAME,
  pwd: process.env.MONGO_APP_PASSWORD,
  roles: [
    {
      role: 'readWrite',
      db: dbName,
    },
  ],
});