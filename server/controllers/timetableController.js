import Timetable from '../models/Timetable.js';

const DEFAULT_DEPARTMENT = 'Computer Engineering';
const publicFields = 'department fileName contentType fileSize uploadedBy createdAt updatedAt';

async function findTimetable(department, fields) {
  let timetable = await Timetable.findOne({ department }).select(fields);
  if (!timetable && department === DEFAULT_DEPARTMENT) {
    timetable = await Timetable.findById('current').select(fields);
  }
  return timetable;
}

export async function getTimetable(req, res) {
  try {
    let timetable = await findTimetable(req.user.department, publicFields);
    if (timetable) await timetable.populate('uploadedBy', 'fullName name');
    return res.json({ timetable });
  } catch (error) {
    console.error('Failed to fetch timetable', error);
    return res.status(500).json({ message: 'Failed to fetch timetable' });
  }
}

export async function getTimetableFile(req, res) {
  try {
    const timetable = await findTimetable(req.user.department, 'fileName contentType data');
    if (!timetable) return res.status(404).json({ message: 'No timetable has been uploaded' });

    const safeFileName = timetable.fileName.replace(/[/\\\r\n"]/g, '_');
    const fallbackFileName = safeFileName.replace(/[^\x20-\x7E]/g, '_');
    const disposition = String(req.query.download).toLowerCase() === 'true'
      ? 'attachment'
      : 'inline';
    res.set({
      'Content-Type': timetable.contentType,
      'Content-Disposition': `${disposition}; filename="${fallbackFileName}"; filename*=UTF-8''${encodeURIComponent(safeFileName)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    return res.send(timetable.data);
  } catch (error) {
    console.error('Failed to fetch timetable file', error);
    return res.status(500).json({ message: 'Failed to fetch timetable file' });
  }
}

export async function uploadTimetable(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'Choose a timetable file to upload' });
  }

  try {
    const fileName = req.file.originalname
      .replace(/[/\\\r\n"]/g, '_')
      .slice(0, 255);
    const update = {
      fileName,
      contentType: req.file.mimetype,
      fileSize: req.file.size,
      data: req.file.buffer,
      uploadedBy: req.user._id,
      department: req.user.department,
    };
    let existing = await Timetable.findOne({ department: req.user.department }).select('_id');
    if (!existing && req.user.department === DEFAULT_DEPARTMENT) {
      existing = await Timetable.findById('current').select('_id');
    }

    const timetable = existing
      ? await Timetable.findByIdAndUpdate(existing._id, { $set: update }, {
          new: true,
          runValidators: true,
        })
          .select(publicFields)
          .populate('uploadedBy', 'fullName name')
      : await Timetable.findOneAndUpdate(
          { department: req.user.department },
          { $set: update, $setOnInsert: { _id: req.user.department } },
          { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        )
          .select(publicFields)
          .populate('uploadedBy', 'fullName name');

    return res.json({ timetable, message: 'Timetable uploaded successfully' });
  } catch (error) {
    console.error('Failed to upload timetable', error);
    return res.status(500).json({ message: 'Failed to upload timetable' });
  }
}
