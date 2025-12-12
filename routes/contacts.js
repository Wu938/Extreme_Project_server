const express = require('express');
const router = express.Router();
const multer = require('multer');
const { contactDB } = require('../services/db');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// File upload middleware - keep file in memory
const upload = multer();

// Get all contacts
router.get('/', (req, res) => {
  try {
    const contacts = contactDB.getAll();
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get favorite contacts
router.get('/favorites', (req, res) => {
  try {
    const contacts = contactDB.getFavorites();
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create a new contact
router.post('/', (req, res) => {
  try {
    const newContact = contactDB.create(req.body);
    res.status(201).json(newContact);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update a contact
router.put('/:id', (req, res) => {
  try {
    const updatedContact = contactDB.update(req.params.id, req.body);
    if (!updatedContact) {
      return res.status(404).json({ message: 'Contact not found' });
    }
    res.json(updatedContact);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Toggle favorite status
router.patch('/:id/favorite', (req, res) => {
  try {
    const contact = contactDB.getById(req.params.id);
    if (!contact) {
      return res.status(404).json({ message: 'Contact not found' });
    }
    
    const updatedContact = contactDB.update(req.params.id, {
      isFavorite: !contact.isFavorite
    });
    
    res.json(updatedContact);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete a contact
router.delete('/:id', (req, res) => {
  try {
    const success = contactDB.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ message: 'Contact not found' });
    }
    res.json({ message: 'Contact deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Export contacts to Excel
router.get('/export', (req, res) => {
  try {
    const contacts = contactDB.getAll();
    
    // Prepare data for Excel
    const excelData = contacts.map(contact => {
      // Create a base object with name and favorite status
      const baseData = {
        Name: contact.name,
        'Is Favorite': contact.isFavorite ? 'Yes' : 'No'
      };
      
      // Add contact methods
      const contactMethodMap = {};
      contact.contactMethods.forEach(method => {
        const key = `${method.type.charAt(0).toUpperCase() + method.type.slice(1)} ${method.label || ''}`.trim();
        contactMethodMap[key] = method.value;
      });
      
      return { ...baseData, ...contactMethodMap };
    });
    
    // Create workbook and worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts');
    
    // Generate Excel buffer
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
    
    // Set response headers
    res.setHeader('Content-Disposition', 'attachment; filename=contacts.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    
    // Send Excel file
    res.send(excelBuffer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Import contacts from Excel
router.post('/import', upload.single('file'), (req, res) => {
  try {
    console.log('Import request received');
    console.log('Request file:', req.file ? req.file.originalname : 'No file');
    
    // Handle file upload
    if (!req.file) {
      console.error('No file uploaded');
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    const file = req.file;
    console.log('Processing file:', file.originalname);
    
    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    console.log('Workbook read successfully');
    
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    console.log('Worksheet retrieved:', workbook.SheetNames[0]);
    
    const excelData = XLSX.utils.sheet_to_json(worksheet);
    console.log('Excel data converted to JSON:', excelData.length, 'rows');
    
    // Process and save contacts
    const importedContacts = [];
    
    for (const row of excelData) {
      console.log('Processing row:', row);
      
      const contact = {
        name: row.Name,
        isFavorite: row['Is Favorite'] === 'Yes',
        contactMethods: []
      };
      
      // Extract contact methods and remark from other columns
      for (const [key, value] of Object.entries(row)) {
        if (key === 'Name' || key === 'Is Favorite') continue;
        
        // Handle remark field
        if (key === '备注' && value) {
          contact.remark = value;
          continue;
        }
        
        // Determine contact method type
        let type = '';
        if (key.toLowerCase().includes('phone')) type = 'phone';
        else if (key.toLowerCase().includes('email')) type = 'email';
        else if (key.toLowerCase().includes('social')) type = 'social';
        else if (key.toLowerCase().includes('address')) type = 'address';
        
        if (type && value) {
          contact.contactMethods.push({
            type,
            value,
            label: key.replace(type.charAt(0).toUpperCase() + type.slice(1), '').trim()
          });
        }
      }
      
      console.log('Creating contact:', contact);
      importedContacts.push(contactDB.create(contact));
    }
    
    console.log('Contacts imported successfully:', importedContacts.length);
    res.json({ message: 'Contacts imported successfully', count: importedContacts.length, contacts: importedContacts });
  } catch (err) {
    console.error('Error importing contacts:', err);
    res.status(400).json({ message: err.message, stack: err.stack });
  }
});

module.exports = router;
