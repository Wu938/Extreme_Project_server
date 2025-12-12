const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/db.json');

// Generate a simple ID
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Read data from JSON file
const readData = () => {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading database:', error);
    return { contacts: [] };
  }
};

// Write data to JSON file
const writeData = (data) => {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing to database:', error);
    return false;
  }
};

// Contact CRUD operations
exports.contactDB = {
  // Get all contacts
  getAll: () => {
    const data = readData();
    return data.contacts;
  },

  // Get contacts by favorite status
  getFavorites: () => {
    const data = readData();
    return data.contacts.filter(contact => contact.isFavorite);
  },

  // Get contact by ID
  getById: (id) => {
    const data = readData();
    return data.contacts.find(contact => contact._id === id);
  },

  // Create a new contact
  create: (contact) => {
    const data = readData();
    const newContact = {
      _id: generateId(),
      isFavorite: false,
      createdAt: new Date().toISOString(),
      ...contact
    };
    data.contacts.push(newContact);
    writeData(data);
    return newContact;
  },

  // Update a contact
  update: (id, updatedContact) => {
    const data = readData();
    const index = data.contacts.findIndex(contact => contact._id === id);
    if (index === -1) return null;
    
    data.contacts[index] = {
      ...data.contacts[index],
      ...updatedContact
    };
    
    writeData(data);
    return data.contacts[index];
  },

  // Delete a contact
  delete: (id) => {
    const data = readData();
    const initialLength = data.contacts.length;
    data.contacts = data.contacts.filter(contact => contact._id !== id);
    
    if (data.contacts.length === initialLength) return false;
    
    writeData(data);
    return true;
  }
};
