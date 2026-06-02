import mongoose from 'mongoose';

if (mongoose.models.CalendarEntry) {
  delete mongoose.models.CalendarEntry;
}

const CalendarEntrySchema = new mongoose.Schema({
  clientName: {
    type: String,
    required: true,
  },
  phoneNumber: {
    type: String,
    default: '',
  },
  occasion: {
    type: String,
    required: true,
  },
  location: {
    type: String,
    default: '',
  },
  categoryType: {
    type: String,
    enum: ['Photo', 'Video', 'Both'],
    default: 'Photo',
  },
  amount: {
    type: Number,
    default: 0,
  },
  eventDate: {
    type: String,
    required: true,
    index: true,
  },
  note: {
    type: String,
    default: '',
  },
}, { timestamps: true });

const CalendarEntry = mongoose.model('CalendarEntry', CalendarEntrySchema);

export default CalendarEntry;