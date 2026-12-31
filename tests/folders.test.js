const test = require('node:test');
const assert = require('node:assert');
const { getDb } = require('../src/db');
const { seedDatabase } = require('../src/seed');
const {
  listFolders,
  createFolder,
  updateFolder,
  deleteFolder,
  assignItemToFolder,
  getFolderContents,
  addFolderMaterial,
  deleteFolderMaterial
} = require('../src/folders');
const { createCourse } = require('../src/lms');
const { createTest } = require('../src/exams');

test('Admin-Only Folders & Material Vault Module', async (t) => {
  const db = getDb(true);
  seedDatabase(db);
  const tenantId = 'ten-zenith-001';

  let folderId = null;
  let courseId = null;
  let quizId = null;
  let matId = null;

  await t.test('1. Creates and lists folders with zero counts initially', () => {
    const f = createFolder(db, {
      tenantId,
      name: 'Class 10 Maths Quizzes',
      folderType: 'QUIZ',
      description: 'Chapter-wise practice quizzes',
      color: '#059669'
    });
    folderId = f.id;
    assert.strictEqual(f.name, 'Class 10 Maths Quizzes');
    assert.strictEqual(f.folder_type, 'QUIZ');

    const all = listFolders(db, tenantId);
    assert.strictEqual(all.length, 1);
    assert.strictEqual(all[0].quiz_count, 0);
    assert.strictEqual(all[0].course_count, 0);
    assert.strictEqual(all[0].material_count, 0);
  });

  await t.test('2. Assigns courses, quizzes & saves private materials into folder', () => {
    const course = createCourse(db, {
      tenantId,
      title: 'HSLC Algebra Crash Course',
      category: 'Board'
    });
    courseId = course.id;

    const quiz = createTest(db, {
      tenantId,
      title: 'Quadratic Equations Quiz #1',
      kind: 'QUIZ',
      durationMinutes: 15
    });
    quizId = quiz.id;

    assignItemToFolder(db, { tenantId, folderId, itemType: 'COURSE', itemId: courseId });
    assignItemToFolder(db, { tenantId, folderId, itemType: 'TEST', itemId: quizId });

    const mat = addFolderMaterial(db, {
      tenantId,
      folderId,
      title: 'Teacher Formula Sheet Link',
      itemType: 'LINK',
      content: 'https://example.com/formulas.pdf'
    });
    matId = mat.id;

    const contents = getFolderContents(db, tenantId, folderId);
    assert.strictEqual(contents.courses.length, 1);
    assert.strictEqual(contents.tests.length, 1);
    assert.strictEqual(contents.materials.length, 1);

    const summary = listFolders(db, tenantId)[0];
    assert.strictEqual(summary.course_count, 1);
    assert.strictEqual(summary.quiz_count, 1);
    assert.strictEqual(summary.material_count, 1);
  });

  await t.test('3. Updates folder metadata and deletes material note', () => {
    const updated = updateFolder(db, tenantId, folderId, { name: 'HSLC Maths Vault', folderType: 'GENERAL' });
    assert.strictEqual(updated.name, 'HSLC Maths Vault');
    assert.strictEqual(updated.folder_type, 'GENERAL');

    deleteFolderMaterial(db, tenantId, matId);
    const contents = getFolderContents(db, tenantId, folderId);
    assert.strictEqual(contents.materials.length, 0);
  });

  await t.test('4. Deleting a folder keeps underlying courses & quizzes safe', () => {
    const del = deleteFolder(db, tenantId, folderId);
    assert.strictEqual(del.deleted, true);

    const courseRow = db.prepare('SELECT id, folder_id FROM courses WHERE id = ?').get(courseId);
    const quizRow = db.prepare('SELECT id, folder_id FROM tests WHERE id = ?').get(quizId);
    assert.ok(courseRow, 'Course must still exist after folder deletion');
    assert.strictEqual(courseRow.folder_id, null);
    assert.ok(quizRow, 'Quiz must still exist after folder deletion');
    assert.strictEqual(quizRow.folder_id, null);
  });
});
