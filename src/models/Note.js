import mongoose from 'mongoose';

// ⚠️ Force model recreation - clears Next.js cache
if (mongoose.models.Note) {
  delete mongoose.models.Note;
}

const NoteSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['personal', 'professional'],
    required: true,
  },
  date: {
    type: String,
    required: true,
  },
  time: {
    type: String,
    default: '',
  },
  text: {
    type: String,
    required: true,
  },
}, { timestamps: true });

const Note = mongoose.model('Note', NoteSchema);

export default Note;