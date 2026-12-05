# MongoDB 7.0, supported by Meteor 3.6's driver (npm-mongo 6.18, Node driver
# 6.18). Moving to 8.0 is possible with this driver, but needs the data's
# featureCompatibilityVersion raised step by step: not done here.
FROM mongo:7.0.48

COPY mongo-init.js /docker-entrypoint-initdb.d/
