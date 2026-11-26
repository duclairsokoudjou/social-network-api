export default {
  development: {
    type: "development",
    port: 3000,
    mongodb:
      "mongodb+srv://mongo_db_username:mongo_db_password@cluster0.4tahh2m.mongodb.net/social_network",
  },
  production: {
    type: "production",
    port: 3000,
    mongodb:
      "mongodb+srv://mongo_db_username:mongo_db_password@cluster0.4tahh2m.mongodb.net/social_network",
  },
};
