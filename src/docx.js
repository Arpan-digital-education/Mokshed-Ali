/**
 * Zero-dependency Word (.docx) Parser & Sample Template Generator
 * Uses only Node.js built-in `node:zlib` to read/write OOXML ZIP archives.
 */
const zlib = require('node:zlib');

// ---------------------------------------------------------------------------
// CRC-32 (IEEE 802.3) for ZIP generation
// ---------------------------------------------------------------------------
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ---------------------------------------------------------------------------
// Pure JS ZIP reader for extracting word/document.xml from .docx
// ---------------------------------------------------------------------------
function extractEntryFromZip(zipBuffer, targetPath) {
  if (!Buffer.isBuffer(zipBuffer) || zipBuffer.length < 22) {
    throw new Error('Invalid .docx file: buffer is too small.');
  }

  // Locate End of Central Directory (EOCD) signature: 0x06054b50
  const minOffset = Math.max(0, zipBuffer.length - 65557);
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= minOffset; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset !== -1) {
    const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
    const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
    let p = cdOffset;

    for (let i = 0; i < totalEntries && p + 46 <= zipBuffer.length; i++) {
      if (zipBuffer.readUInt32LE(p) !== 0x02014b50) break;

      const method = zipBuffer.readUInt16LE(p + 10);
      const compSize = zipBuffer.readUInt32LE(p + 20);
      const nameLen = zipBuffer.readUInt16LE(p + 28);
      const extraLen = zipBuffer.readUInt16LE(p + 30);
      const commentLen = zipBuffer.readUInt16LE(p + 32);
      const localOffset = zipBuffer.readUInt32LE(p + 42);
      const name = zipBuffer.subarray(p + 46, p + 46 + nameLen).toString('utf8').replace(/\\/g, '/');

      if (name === targetPath) {
        if (localOffset + 30 > zipBuffer.length || zipBuffer.readUInt32LE(localOffset) !== 0x04034b50) {
          throw new Error('Corrupt .docx ZIP local header.');
        }
        const lhNameLen = zipBuffer.readUInt16LE(localOffset + 26);
        const lhExtraLen = zipBuffer.readUInt16LE(localOffset + 28);
        const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
        const rawSlice = zipBuffer.subarray(dataStart, dataStart + compSize);

        if (method === 0) return rawSlice.toString('utf8');
        if (method === 8) return zlib.inflateRawSync(rawSlice).toString('utf8');
        throw new Error(`Unsupported ZIP compression method: ${method}`);
      }

      p += 46 + nameLen + extraLen + commentLen;
    }
  }

  // Fallback linear scan of local headers (handles rare files with missing EOCD)
  let offset = 0;
  while (offset + 30 <= zipBuffer.length) {
    if (zipBuffer.readUInt32LE(offset) !== 0x04034b50) break;
    const method = zipBuffer.readUInt16LE(offset + 8);
    const compSize = zipBuffer.readUInt32LE(offset + 18);
    const nameLen = zipBuffer.readUInt16LE(offset + 26);
    const extraLen = zipBuffer.readUInt16LE(offset + 28);
    const name = zipBuffer.subarray(offset + 30, offset + 30 + nameLen).toString('utf8').replace(/\\/g, '/');
    const dataStart = offset + 30 + nameLen + extraLen;

    if (name === targetPath && compSize > 0) {
      const rawSlice = zipBuffer.subarray(dataStart, dataStart + compSize);
      if (method === 0) return rawSlice.toString('utf8');
      if (method === 8) return zlib.inflateRawSync(rawSlice).toString('utf8');
    }

    if (compSize === 0) break;
    offset = dataStart + compSize;
  }

  throw new Error(`Could not find '${targetPath}' inside the uploaded .docx file. Make sure it is a valid Word (.docx) document.`);
}

// ---------------------------------------------------------------------------
// XML helpers
// ---------------------------------------------------------------------------
function decodeXmlEntities(str) {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function extractParagraphText(pXml) {
  let out = '';
  const tokenRegex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br(?:\s[^>]*)?\/>|<w:cr\s*\/>/g;
  let match;
  while ((match = tokenRegex.exec(pXml)) !== null) {
    if (match[1] !== undefined) {
      out += decodeXmlEntities(match[1]);
    } else if (match[0].startsWith('<w:tab')) {
      out += '\t';
    } else {
      out += '\n';
    }
  }
  return out;
}

function extractDocxContent(documentXml) {
  const tables = [];

  // Extract tables first so we can keep table rows separate from prose paragraphs
  const xmlWithoutTables = documentXml.replace(/<w:tbl\b[^>]*>([\s\S]*?)<\/w:tbl>/g, (_, tblXml) => {
    const rows = [];
    const trRegex = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g;
    let trMatch;
    while ((trMatch = trRegex.exec(tblXml)) !== null) {
      const cells = [];
      const tcRegex = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g;
      let tcMatch;
      while ((tcMatch = tcRegex.exec(trMatch[1])) !== null) {
        const cellParas = [];
        const cpRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
        let cpMatch;
        while ((cpMatch = cpRegex.exec(tcMatch[1])) !== null) {
          const t = extractParagraphText(cpMatch[1]).trim();
          if (t) cellParas.push(t);
        }
        cells.push(cellParas.join(' ').trim());
      }
      if (cells.some(c => c !== '')) rows.push(cells);
    }
    if (rows.length > 0) tables.push(rows);
    return '';
  });

  const paragraphs = [];
  const pRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
  let pMatch;
  while ((pMatch = pRegex.exec(xmlWithoutTables)) !== null) {
    const text = extractParagraphText(pMatch[1]);
    // Split embedded line breaks (<w:br/>) into individual lines
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) paragraphs.push(trimmed);
    }
  }

  return {
    paragraphs,
    tables,
    text: paragraphs.join('\n')
  };
}

// ---------------------------------------------------------------------------
// Assamese & English label normalization
// ---------------------------------------------------------------------------
const ASSAMESE_DIGIT_MAP = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
};

const OPTION_LETTER_MAP = {
  'A': 'A', 'B': 'B', 'C': 'C', 'D': 'D',
  'ক': 'A', 'খ': 'B', 'গ': 'C', 'ঘ': 'D',
  '1': 'A', '2': 'B', '3': 'C', '4': 'D'
};

function normalizeAnswerKey(raw) {
  const cleaned = String(raw || '').trim().toUpperCase().replace(/^[(\[]|[).\]\s]+$/g, '');
  if (OPTION_LETTER_MAP[cleaned]) return OPTION_LETTER_MAP[cleaned];
  const first = cleaned.charAt(0);
  return OPTION_LETTER_MAP[first] || cleaned;
}

// ---------------------------------------------------------------------------
// Question / Quiz MCQ parser
// ---------------------------------------------------------------------------
function parseQuestionsFromContent(content, defaults = {}) {
  const defaultMarks = Number.isFinite(Number(defaults.marks)) ? Number(defaults.marks) : 4;
  const defaultNegative = Number.isFinite(Number(defaults.negativeMarks)) ? Number(defaults.negativeMarks) : 1;

  const items = [];
  const warnings = [];

  // 1. Parse table rows if present
  for (const table of content.tables || []) {
    if (table.length === 0) continue;
    let startIdx = 0;
    const firstRow = table[0].map(c => c.toLowerCase());
    if (firstRow[0].includes('question') || firstRow[0].includes('প্রশ্ন') || firstRow[0] === 'q') {
      startIdx = 1;
    }

    for (let r = startIdx; r < table.length; r++) {
      const row = table[r];
      if (row.length < 5) {
        warnings.push(`Table row ${r + 1} skipped (expected at least 6 columns: Question, A, B, C, D, Answer).`);
        continue;
      }
      const qText = row[0].trim();
      const options = [
        { id: 'A', text: (row[1] || '').trim() },
        { id: 'B', text: (row[2] || '').trim() },
        { id: 'C', text: (row[3] || '').trim() },
        { id: 'D', text: (row[4] || '').trim() }
      ].filter(o => o.text !== '');

      const answer = normalizeAnswerKey(row[5] || '');
      const marks = row[6] && !isNaN(parseFloat(row[6])) ? parseFloat(row[6]) : defaultMarks;
      const negativeMarks = row[7] && !isNaN(parseFloat(row[7])) ? parseFloat(row[7]) : defaultNegative;
      const solutionText = (row[8] || '').trim();

      const valid = Boolean(qText && options.length >= 2 && options.some(o => o.id === answer));
      items.push({
        questionText: qText,
        questionType: 'SINGLE_CHOICE',
        options,
        correctAnswer: answer,
        marks,
        negativeMarks,
        solutionText,
        valid,
        error: valid ? null : 'Missing question text, options, or valid Answer (A/B/C/D).'
      });
    }
  }

  // 2. Parse paragraph-style questions
  const paragraphs = content.paragraphs || [];
  let current = null;

  const flushCurrent = () => {
    if (!current) return;
    const hasOptions = current.options.length >= 2;
    const validAnswer = current.correctAnswer && current.options.some(o => o.id === current.correctAnswer);
    const valid = Boolean(current.questionText && hasOptions && validAnswer);
    let error = null;
    if (!current.questionText) error = 'Missing question text';
    else if (!hasOptions) error = 'At least 2 options (A/B/C/D) are required';
    else if (!validAnswer) error = `Answer "${current.correctAnswer || '(missing)'}" does not match available options`;

    items.push({
      questionText: current.questionText.trim(),
      questionType: 'SINGLE_CHOICE',
      options: current.options,
      correctAnswer: current.correctAnswer,
      marks: current.marks,
      negativeMarks: current.negativeMarks,
      solutionText: current.solutionText.trim(),
      valid,
      error
    });
    current = null;
  };

  const qStartRegex = /^(?:Q(?:uestion)?\s*[\d০-৯]+|প্[রৰ]শ্ন\s*[\d০-৯]+|[\d০-৯]+)\s*[.):-]\s*(.+)$/i;
  const optRegex = /^(?:\(([A-Da-dকখগঘ])\)\s*([.):\-])?\s*|([A-Da-dকখগঘ])\s*[.):\-]\s*)(.+)$/;
  const ansRegex = /^(?:Ans(?:wer)?|Correct(?:\s*Answer)?|Key|উত্তৰ|সঠিক\s*উত্তৰ)\s*[:\-=]\s*(.+)$/i;
  const marksRegex = /^(?:Marks?|নম্বৰ)\s*[:\-=]\s*([\d.]+)/i;
  const negRegex = /^(?:Neg(?:ative(?:\s*Marks?)?)?|ঋণাত্মক)\s*[:\-=]\s*([\d.]+)/i;
  const expRegex = /^(?:Exp(?:lanation)?|Sol(?:ution)?|ব্যাখ্যা)\s*[:\-=]\s*(.+)$/i;

  for (const rawLine of paragraphs) {
    const line = rawLine.trim();
    if (!line) continue;

    // Skip obvious pipe-delimited header line
    if (/^question\s*\|/i.test(line)) continue;

    // Pipe-delimited single-line question: Q | A | B | C | D | Ans | Marks | Neg | Exp
    if (line.includes('|') && !current) {
      const parts = line.split('|').map(s => s.trim());
      if (parts.length >= 6) {
        const options = [
          { id: 'A', text: parts[1] },
          { id: 'B', text: parts[2] },
          { id: 'C', text: parts[3] },
          { id: 'D', text: parts[4] }
        ].filter(o => o.text);
        const answer = normalizeAnswerKey(parts[5]);
        const marks = parts[6] && !isNaN(parseFloat(parts[6])) ? parseFloat(parts[6]) : defaultMarks;
        const negativeMarks = parts[7] && !isNaN(parseFloat(parts[7])) ? parseFloat(parts[7]) : defaultNegative;
        const solutionText = parts[8] || '';
        const valid = Boolean(parts[0] && options.length >= 2 && options.some(o => o.id === answer));
        items.push({
          questionText: parts[0],
          questionType: 'SINGLE_CHOICE',
          options,
          correctAnswer: answer,
          marks,
          negativeMarks,
          solutionText,
          valid,
          error: valid ? null : 'Invalid pipe-delimited question row.'
        });
        continue;
      }
    }

    const ansMatch = line.match(ansRegex);
    if (ansMatch && current) {
      current.correctAnswer = normalizeAnswerKey(ansMatch[1]);
      continue;
    }

    const marksMatch = line.match(marksRegex);
    if (marksMatch && current) {
      current.marks = parseFloat(marksMatch[1]);
      continue;
    }

    const negMatch = line.match(negRegex);
    if (negMatch && current) {
      current.negativeMarks = parseFloat(negMatch[1]);
      continue;
    }

    const expMatch = line.match(expRegex);
    if (expMatch && current) {
      current.solutionText = expMatch[1];
      continue;
    }

    const qMatch = line.match(qStartRegex);
    if (qMatch) {
      // Only start a new question if we aren't expecting options inside an existing empty question
      if (current) flushCurrent();
      current = {
        questionText: qMatch[1],
        options: [],
        correctAnswer: '',
        marks: defaultMarks,
        negativeMarks: defaultNegative,
        solutionText: ''
      };
      continue;
    }

    const optMatch = line.match(optRegex);
    if (optMatch && current) {
      const rawKey = (optMatch[1] || optMatch[3] || '').trim();
      const rawText = (optMatch[4] || '').trim();
      const optId = OPTION_LETTER_MAP[rawKey.toUpperCase()] || OPTION_LETTER_MAP[rawKey] || rawKey.toUpperCase();
      if (rawText) current.options.push({ id: optId, text: rawText });
      continue;
    }

    // Continuation line for question text or explanation
    if (current) {
      if (current.solutionText) {
        current.solutionText += ' ' + line;
      } else if (current.options.length === 0) {
        current.questionText += ' ' + line;
      } else {
        warnings.push(`Ignored unrecognized line: "${line.slice(0, 60)}"`);
      }
    }
  }

  flushCurrent();

  return {
    items,
    warnings,
    validCount: items.filter(i => i.valid).length,
    invalidCount: items.filter(i => !i.valid).length
  };
}

// ---------------------------------------------------------------------------
// Students bulk parser
// ---------------------------------------------------------------------------
function parseStudentsFromContent(content) {
  const items = [];
  const warnings = [];

  const pushRow = (cells, label) => {
    const fullName = String(cells[0] || '').trim();
    const phoneNumber = String(cells[1] || '').trim().replace(/\s+/g, '');
    const email = String(cells[2] || '').trim();
    const rollNumber = String(cells[3] || '').trim();
    const guardianPhone = String(cells[4] || '').trim().replace(/\s+/g, '');

    if (!fullName && !phoneNumber) return;

    const lowerName = fullName.toLowerCase();
    if (lowerName === 'name' || lowerName === 'full name' || lowerName === 'student name' || fullName.includes('নাম')) {
      return; // Skip header row
    }

    const digits = phoneNumber.replace(/\D/g, '');
    const valid = Boolean(fullName.length >= 2 && digits.length >= 10);
    items.push({
      fullName,
      phoneNumber: phoneNumber.startsWith('+') ? phoneNumber : (digits.length === 10 ? `+91${digits}` : phoneNumber),
      email,
      rollNumber,
      guardianPhone,
      valid,
      error: valid ? null : `Row ${label}: requires valid Name and 10+ digit Phone number.`
    });
  };

  // 1. From Word tables
  for (const table of content.tables || []) {
    table.forEach((row, idx) => pushRow(row, `table-${idx + 1}`));
  }

  // 2. From paragraphs (pipe, tab, or comma separated)
  (content.paragraphs || []).forEach((line, idx) => {
    const clean = line.replace(/^\d+[.)]\s*/, '').trim();
    if (!clean) return;
    let sep = null;
    if (clean.includes('|')) sep = '|';
    else if (clean.includes('\t')) sep = '\t';
    else if (clean.includes(',')) sep = ',';

    if (!sep) {
      warnings.push(`Line ${idx + 1} skipped (use Name | Phone | Email | Roll): "${clean.slice(0, 60)}"`);
      return;
    }
    const parts = clean.split(sep).map(s => s.trim());
    pushRow(parts, `line-${idx + 1}`);
  });

  return {
    items,
    warnings,
    validCount: items.filter(i => i.valid).length,
    invalidCount: items.filter(i => !i.valid).length
  };
}

// ---------------------------------------------------------------------------
// Public entry point: parse buffer (.docx or .txt / .csv)
// ---------------------------------------------------------------------------
function parseBulkUploadBuffer(buffer, { fileName = 'upload.docx', uploadType = 'QUESTIONS', defaults = {} } = {}) {
  const lower = String(fileName).toLowerCase();
  let content;

  if (lower.endsWith('.docx')) {
    const xml = extractEntryFromZip(buffer, 'word/document.xml');
    content = extractDocxContent(xml);
  } else if (lower.endsWith('.txt') || lower.endsWith('.csv')) {
    const text = buffer.toString('utf8');
    content = {
      paragraphs: text.split(/\r?\n/).map(l => l.trim()).filter(Boolean),
      tables: [],
      text
    };
  } else {
    throw new Error('Unsupported file type. Please upload a .docx Word document (or .txt / .csv file).');
  }

  const parsed = uploadType === 'STUDENTS'
    ? parseStudentsFromContent(content)
    : parseQuestionsFromContent(content, defaults);

  return {
    fileName,
    uploadType,
    paragraphCount: content.paragraphs.length,
    tableCount: content.tables.length,
    ...parsed
  };
}

// ---------------------------------------------------------------------------
// Pure JS Stored-ZIP (.docx) Template Generator
// ---------------------------------------------------------------------------
function buildZip(files) {
  const localParts = [];
  const cdParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const dataBuf = Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content, 'utf8');
    const fileCrc = crc32(dataBuf);

    // Local File Header (30 bytes)
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0, 6);
    lh.writeUInt16LE(0, 8); // Stored (no compression)
    lh.writeUInt16LE(0, 10);
    lh.writeUInt16LE(0, 12);
    lh.writeUInt32LE(fileCrc, 14);
    lh.writeUInt32LE(dataBuf.length, 18);
    lh.writeUInt32LE(dataBuf.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);

    localParts.push(lh, nameBuf, dataBuf);

    // Central Directory Header (46 bytes)
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(0, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0, 14);
    cd.writeUInt32LE(fileCrc, 16);
    cd.writeUInt32LE(dataBuf.length, 20);
    cd.writeUInt32LE(dataBuf.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);

    cdParts.push(cd, nameBuf);
    offset += lh.length + nameBuf.length + dataBuf.length;
  }

  const cdBuffer = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, cdBuffer, eocd]);
}

function buildDocxFromLines(lines) {
  const paragraphsXml = lines
    .map(line => `<w:p><w:r><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`)
    .join('');

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphsXml}
    <w:sectPr/>
  </w:body>
</w:document>`;

  return buildZip([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: relsXml },
    { name: 'word/document.xml', content: documentXml }
  ]);
}

function buildSampleDocx(type = 'QUESTIONS') {
  if (type === 'STUDENTS') {
    return buildDocxFromLines([
      'Name | Phone | Email | Roll Number | Guardian Phone',
      'Bikash Das | +919864011101 | bikash.das@example.com | ZN-2026-101 | +919864011100',
      'Mousumi Borah | +919864011102 | mousumi.b@example.com | ZN-2026-102 | +919864011199',
      'Pranjal Kalita | +919864011103 | pranjal.k@example.com | ZN-2026-103 | +919864011188'
    ]);
  }

  return buildDocxFromLines([
    'Q1. What is the SI unit of Force?',
    'A) Joule',
    'B) Newton',
    'C) Watt',
    'D) Pascal',
    'Answer: B',
    'Marks: 4',
    'Negative: 1',
    'Explanation: Force = mass x acceleration, measured in Newtons (N).',
    '',
    'Q2. Which gas is most abundant in Earth\'s atmosphere?',
    'A) Oxygen',
    'B) Carbon Dioxide',
    'C) Nitrogen',
    'D) Argon',
    'Answer: C',
    'Marks: 4',
    'Negative: 1',
    'Explanation: Nitrogen makes up roughly 78% of Earth\'s atmosphere.',
    '',
    'Q3. অসমৰ ৰাজধানী কোনখন?',
    'A) গুৱাহাটী',
    'B) দিছপুৰ',
    'C) যোৰহাট',
    'D) ডিব্ৰুগড়',
    'উত্তৰ: B',
    'Marks: 4',
    'Negative: 1',
    'Explanation: ১৯৭৩ চনৰ পৰা দিছপুৰ অসমৰ ৰাজধানী।'
  ]);
}

module.exports = {
  extractEntryFromZip,
  extractDocxContent,
  parseQuestionsFromContent,
  parseStudentsFromContent,
  parseBulkUploadBuffer,
  buildDocxFromLines,
  buildSampleDocx,
  crc32
};
