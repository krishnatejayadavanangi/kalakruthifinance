import mongoose from 'mongoose';

if (mongoose.models.Event) {
  delete mongoose.models.Event;
}

const EventSchema = new mongoose.Schema({
  clientName:         { type: String, required: true },
  mobileNumber:       { type: String, default: '' },
  occasionType:       { type: String, required: true },
  eventDate:          { type: Date,   required: true },
  eventLocation:      { type: String, default: '' },
  albumSheets:        { type: Number, default: 0 },
  albumType:          { type: String, default: 'Photo Sheet' },
  videoCoverageHours: { type: Number, default: 0 },
  amount:             { type: Number, default: 0 },
  allowance:          { type: Number, default: 0 },
  advance:            { type: Number, default: 0 },
  note:               { type: String, default: '' },
  isUrgent:           { type: Boolean, default: false },
  // ✅ TWO separate statuses
  sheetStatus:        { type: String, default: 'Pending' },
  videoStatus:        { type: String, default: 'Pending' },
  // Keep old field for backward compatibility
  status:             { type: String, default: 'Pending' },
}, { timestamps: true });

const Event = mongoose.model('Event', EventSchema);
export default Event;