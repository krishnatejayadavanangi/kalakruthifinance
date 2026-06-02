// Run this once in your project root:
// node migrate-events.js
//
// This script fixes existing Event documents that were saved
// before albumSheets / albumType / videoCoverageHours were added.

import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGODB_URI || 'YOUR_MONGODB_URI_HERE';

await mongoose.connect(MONGO_URI);

const EventSchema = new mongoose.Schema({}, { strict: false });
const Event = mongoose.models.Event || mongoose.model('Event', EventSchema);

const events = await Event.find({});
console.log(`Found ${events.length} events`);

let updated = 0;

for (const event of events) {
  const changes = {};

  // If albumType is missing, default to 'Photo Sheet'
  if (!event.albumType) {
    changes.albumType = 'Photo Sheet';
  }

  // If albumSheets is missing but old field 'photoSheets' exists, migrate it
  if (event.albumSheets === undefined || event.albumSheets === null) {
    changes.albumSheets = event.photoSheets ?? event.albums ?? 0;
  }

  // If videoCoverageHours is missing, default to 0
  if (event.videoCoverageHours === undefined || event.videoCoverageHours === null) {
    changes.videoCoverageHours = 0;
  }

  // If note is missing but old field 'additionalNotes' exists, migrate it
  if (!event.note && event.additionalNotes) {
    changes.note = event.additionalNotes;
  }

  if (Object.keys(changes).length > 0) {
    await Event.updateOne({ _id: event._id }, { $set: changes });
    console.log(`Updated: ${event.clientName}`, changes);
    updated++;
  }
}

console.log(`\nDone. Updated ${updated} of ${events.length} events.`);
await mongoose.disconnect();