import mongoose from 'mongoose';

// Images envoyées depuis l'administration. Elles sont stockées dans MongoDB car le disque des
// hébergeurs gratuits (Render, etc.) est effacé à chaque redéploiement.
const uploadSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: Number,
  },
  { timestamps: true }
);

export const Upload = mongoose.model('Upload', uploadSchema);
