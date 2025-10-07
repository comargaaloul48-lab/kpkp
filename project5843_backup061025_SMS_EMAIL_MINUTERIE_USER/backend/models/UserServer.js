const { DataTypes } = require('sequelize');
module.exports = (sequelize) => {
  return sequelize.define('UserServer', {
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
    },
    serverId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
    }
  });
};