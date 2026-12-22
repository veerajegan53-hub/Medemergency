require('dotenv').config();

module.exports = {
  port: process.env.PORT || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_insecure_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  uploadDirectory: process.env.UPLOAD_DIRECTORY || './src/uploads',
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB || 15),
  pythonAiUrl: process.env.PYTHON_AI_URL || 'http://localhost:8001',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
};