const path = require('path')
const Cloud = require('@google-cloud/storage')
const serviceKey = path.join(__dirname, './muslimwisdom-13e9bb14830f.json')

const { Storage } = Cloud
const storage = new Storage({ keyFilename: serviceKey })
module.exports = storage