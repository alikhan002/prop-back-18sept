const mongoose = require('mongoose');
const Partner = require('./models/Partner');

async function checkPartners() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://aliakber:aliakber123@cluster0.mongodb.net/amz-properties');
    console.log('Connected to database');
    
    const partners = await Partner.find().sort({createdAt: -1}).limit(5);
    console.log('\nRecent Partners:');
    console.log('================');
    
    if (partners.length === 0) {
      console.log('No partners found in database');
    } else {
      partners.forEach((partner, index) => {
        console.log(`${index + 1}. Name: ${partner.name}`);
        console.log(`   Email: ${partner.email}`);
        console.log(`   Status: ${partner.status}`);
        console.log(`   Created: ${partner.createdAt}`);
        console.log('   ---');
      });
    }
    
    await mongoose.disconnect();
    console.log('\nDatabase connection closed');
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkPartners();