const crypto = require('node:crypto');

const VALID_FOLDER_TYPES = ['COURSE', 'QUIZ', 'EXAM', 'GENERAL'];
const VALID_MATERIAL_TYPES = ['NOTE', 'LINK'];

function listFolders(db, tenantId, folderType = null) {
  let query = `
    SELECT f.*,
           (SELECT COUNT(*) FROM courses c WHERE c.tenant_id = f.tenant_id AND c.folder_id = f.id) as course_count,
           (SELECT COUNT(*) FROM tests t WHERE t.tenant_id = f.tenant_id AND t.folder_id = f.id AND COALESCE(t.kind, 'EXAM') = 'QUIZ') as quiz_count,
           (SELECT COUNT(*) FROM tests t WHERE t.tenant_id = f.tenant_id AND t.folder_id = f.id AND COALESCE(t.kind, 'EXAM') = 'EXAM') as exam_count,
           (SELECT COUNT(*) FROM admin_folder_materials m WHERE m.tenant_id = f.tenant_id AND m.folder_id = f.id) as material_count
    FROM admin_folders f
    WHERE f.tenant_id = ?
  `;
  const params = [tenantId];
  if (folderType && VALID_FOLDER_TYPES.includes(String(folderType).toUpperCase())) {
    query += ' AND f.folder_type = ?';
    params.push(String(folderType).toUpperCase());
  }
  query += ' ORDER BY f.created_at DESC';
  return db.prepare(query).all(...params);
}

function createFolder(db, { tenantId, name, folderType = 'GENERAL', description = '', color = '#2563eb', parentId = null }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Folder name is required');
  const safeType = VALID_FOLDER_TYPES.includes(String(folderType || '').toUpperCase())
    ? String(folderType).toUpperCase()
    : 'GENERAL';
  const id = 'fld-' + crypto.randomBytes(4).toString('hex');
  db.prepare(`
    INSERT INTO admin_folders (id, tenant_id, folder_type, name, description, color, parent_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, safeType, cleanName, String(description || '').trim(), String(color || '#2563eb').trim(), parentId || null);
  return db.prepare('SELECT * FROM admin_folders WHERE id = ?').get(id);
}

function updateFolder(db, tenantId, folderId, { name, description, color, folderType }) {
  const existing = db.prepare('SELECT * FROM admin_folders WHERE id = ? AND tenant_id = ?').get(folderId, tenantId);
  if (!existing) {
    const err = new Error('Folder not found');
    err.statusCode = 404;
    throw err;
  }
  const nextName = name !== undefined ? String(name).trim() : existing.name;
  if (!nextName) throw new Error('Folder name cannot be empty');
  const nextDesc = description !== undefined ? String(description).trim() : existing.description;
  const nextColor = color !== undefined ? String(color).trim() : existing.color;
  const nextType = folderType !== undefined && VALID_FOLDER_TYPES.includes(String(folderType).toUpperCase())
    ? String(folderType).toUpperCase()
    : existing.folder_type;

  db.prepare(`
    UPDATE admin_folders
    SET name = ?, description = ?, color = ?, folder_type = ?
    WHERE id = ? AND tenant_id = ?
  `).run(nextName, nextDesc, nextColor, nextType, folderId, tenantId);
  return db.prepare('SELECT * FROM admin_folders WHERE id = ?').get(folderId);
}

function deleteFolder(db, tenantId, folderId) {
  const existing = db.prepare('SELECT id FROM admin_folders WHERE id = ? AND tenant_id = ?').get(folderId, tenantId);
  if (!existing) {
    const err = new Error('Folder not found');
    err.statusCode = 404;
    throw err;
  }
  // Unassign items safely so courses, quizzes, and exams are NEVER deleted when a folder is removed
  db.prepare('UPDATE courses SET folder_id = NULL WHERE tenant_id = ? AND folder_id = ?').run(tenantId, folderId);
  db.prepare('UPDATE tests SET folder_id = NULL WHERE tenant_id = ? AND folder_id = ?').run(tenantId, folderId);
  db.prepare('DELETE FROM admin_folders WHERE id = ? AND tenant_id = ?').run(folderId, tenantId);
  return { deleted: true, folderId };
}

function assignItemToFolder(db, { tenantId, folderId, itemType, itemId }) {
  const type = String(itemType || '').toUpperCase();
  if (folderId) {
    const folder = db.prepare('SELECT id FROM admin_folders WHERE id = ? AND tenant_id = ?').get(folderId, tenantId);
    if (!folder) {
      const err = new Error('Target folder not found');
      err.statusCode = 404;
      throw err;
    }
  }
  if (type === 'COURSE') {
    const row = db.prepare('SELECT id FROM courses WHERE id = ? AND tenant_id = ?').get(itemId, tenantId);
    if (!row) { const err = new Error('Course not found'); err.statusCode = 404; throw err; }
    db.prepare('UPDATE courses SET folder_id = ? WHERE id = ? AND tenant_id = ?').run(folderId || null, itemId, tenantId);
    return { updated: true, itemType: 'COURSE', itemId, folderId: folderId || null };
  }
  if (type === 'TEST' || type === 'QUIZ' || type === 'EXAM') {
    const row = db.prepare('SELECT id FROM tests WHERE id = ? AND tenant_id = ?').get(itemId, tenantId);
    if (!row) { const err = new Error('Quiz / Exam not found'); err.statusCode = 404; throw err; }
    db.prepare('UPDATE tests SET folder_id = ? WHERE id = ? AND tenant_id = ?').run(folderId || null, itemId, tenantId);
    return { updated: true, itemType: 'TEST', itemId, folderId: folderId || null };
  }
  throw new Error('Invalid item type (expected COURSE, QUIZ, EXAM, or TEST)');
}

function getFolderContents(db, tenantId, folderId) {
  const folder = db.prepare('SELECT * FROM admin_folders WHERE id = ? AND tenant_id = ?').get(folderId, tenantId);
  if (!folder) {
    const err = new Error('Folder not found');
    err.statusCode = 404;
    throw err;
  }
  const courses = db.prepare(`
    SELECT id, title, category, instructor, price, is_published
    FROM courses
    WHERE tenant_id = ? AND folder_id = ?
    ORDER BY created_at DESC
  `).all(tenantId, folderId);

  const tests = db.prepare(`
    SELECT t.id, t.title, COALESCE(t.kind, 'EXAM') as kind, t.duration_minutes, t.total_marks,
           (SELECT COUNT(*) FROM test_questions q WHERE q.test_id = t.id) as question_count
    FROM tests t
    WHERE t.tenant_id = ? AND t.folder_id = ?
    ORDER BY t.rowid DESC
  `).all(tenantId, folderId);

  const materials = db.prepare(`
    SELECT id, title, item_type, content, created_at
    FROM admin_folder_materials
    WHERE tenant_id = ? AND folder_id = ?
    ORDER BY created_at DESC
  `).all(tenantId, folderId);

  return { folder, courses, tests, materials };
}

function addFolderMaterial(db, { tenantId, folderId, title, itemType = 'NOTE', content = '' }) {
  const folder = db.prepare('SELECT id FROM admin_folders WHERE id = ? AND tenant_id = ?').get(folderId, tenantId);
  if (!folder) {
    const err = new Error('Folder not found');
    err.statusCode = 404;
    throw err;
  }
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) throw new Error('Material title is required');
  const safeType = VALID_MATERIAL_TYPES.includes(String(itemType || '').toUpperCase())
    ? String(itemType).toUpperCase()
    : 'NOTE';
  const id = 'mat-' + crypto.randomBytes(4).toString('hex');
  db.prepare(`
    INSERT INTO admin_folder_materials (id, tenant_id, folder_id, title, item_type, content)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, folderId, cleanTitle, safeType, String(content || '').trim());
  return db.prepare('SELECT * FROM admin_folder_materials WHERE id = ?').get(id);
}

function deleteFolderMaterial(db, tenantId, materialId) {
  db.prepare('DELETE FROM admin_folder_materials WHERE id = ? AND tenant_id = ?').run(materialId, tenantId);
  return { deleted: true, materialId };
}

module.exports = {
  listFolders,
  createFolder,
  updateFolder,
  deleteFolder,
  assignItemToFolder,
  getFolderContents,
  addFolderMaterial,
  deleteFolderMaterial
};
