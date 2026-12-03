// Adds 50 Nigerian test contacts to ONE user's account.
// Usage:  npm run seed -- you@example.com          -> adds the test contacts to that user
//         npm run seed:remove -- you@example.com   -> removes only those test contacts
// Sign up in the app first, then use the same email here.
// It also moves any old contacts saved before accounts existed into that user's list.
// Test contact emails use example.com, so none are real.
require('dotenv').config();
const mongoose = require('mongoose');
const Contact = require('./models/Contact');
const User = require('./models/User');

const people = [
  ['Adebayo Ogunleye', '+234 803 412 7765'],
  ['Chiamaka Okonkwo', '+234 806 231 9084'],
  ['Musa Abdullahi', '+234 802 774 1290'],
  ['Folake Adeyemi', '+234 813 560 2241'],
  ['Emeka Nwosu', '+234 805 918 3307'],
  ['Aisha Bello', '+234 809 145 6672'],
  ['Tunde Bakare', '+234 703 882 4519'],
  ['Ngozi Eze', '+234 816 309 7752'],
  ['Ibrahim Sani', '+234 807 662 0138'],
  ['Funmilayo Akinola', '+234 701 245 8890'],
  ['Chukwuemeka Obi', '+234 818 473 5521'],
  ['Zainab Usman', '+234 903 618 2207'],
  ['Olumide Fashola', '+234 810 337 9946'],
  ['Adaeze Uchenna', '+234 814 206 4473'],
  ['Yusuf Garba', '+234 706 551 3082'],
  ['Bukola Ojo', '+234 905 774 1168'],
  ['Ikechukwu Anyanwu', '+234 808 990 2315'],
  ['Hauwa Mohammed', '+234 812 438 6604'],
  ['Segun Olatunji', '+234 802 127 5539'],
  ['Ifeoma Chukwu', '+234 703 649 8812'],
  ['Abubakar Danjuma', '+234 806 372 4401'],
  ['Kemi Afolabi', '+234 809 853 1726'],
  ['Obinna Okafor', '+234 813 904 6638'],
  ['Hadiza Lawal', '+234 701 528 3390'],
  ['Damilola Ogunbiyi', '+234 816 760 2254'],
  ['Chinedu Igwe', '+234 803 215 9981'],
  ['Fatima Abubakar', '+234 907 443 1870'],
  ['Babatunde Adeleke', '+234 805 386 7723'],
  ['Amarachi Nnamdi', '+234 818 117 4405'],
  ['Suleiman Bala', '+234 708 694 2259'],
  ['Yetunde Ilori', '+234 810 802 5516'],
  ['Kelechi Mbah', '+234 814 559 7034'],
  ['Maryam Aliyu', '+234 902 336 8147'],
  ['Oluwaseun Adebanjo', '+234 807 471 3962'],
  ['Uchechi Ezeani', '+234 812 980 6625'],
  ['Aminu Kabiru', '+234 703 263 1498'],
  ['Titilayo Balogun', '+234 806 715 4083'],
  ['Nnamdi Okoro', '+234 809 532 7710'],
  ['Halima Yakubu', '+234 816 148 9925'],
  ['Kunle Ajayi', '+234 802 697 3354'],
  ['Chioma Agu', '+234 813 384 2267'],
  ['Bello Haruna', '+234 701 920 5583'],
  ['Omolara Ogunsanya', '+234 905 607 1149'],
  ['Ebuka Onyekachi', '+234 818 249 6670'],
  ['Rukayat Salami', '+234 803 776 0392'],
  ['Osagie Igbinedion', '+234 810 455 8817'],
  ['Efe Okoro-Edewor', '+234 806 931 2246'],
  ['Ekaete Udoh', '+234 814 682 7731'],
  ['Tamuno Briggs', '+234 703 118 4465'],
  ['Nkechi Ibe', '+234 809 367 5508'],
];

// Every 6th person has no email, so you can see how the app handles that
const toEmail = (name) =>
  name.toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/).join('.') + '@example.com';

const contacts = people.map(([name, phone], i) => ({
  name,
  phone,
  email: i % 6 === 5 ? undefined : toEmail(name),
}));

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is missing from server/.env');
  const email = process.argv.slice(2).find((a) => a.includes('@'));
  if (!email) throw new Error('Add your account email, e.g.  npm run seed -- you@example.com');

  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) throw new Error(`No account found for ${email}. Sign up in the app first.`);

  const names = contacts.map((c) => c.name);

  if (process.argv.includes('--remove')) {
    const { deletedCount } = await Contact.deleteMany({ owner: user._id, name: { $in: names } });
    console.log(`Removed ${deletedCount} test contacts from ${user.email}.`);
  } else {
    // Contacts saved before user accounts existed have no owner: give them to this user
    const { modifiedCount } = await Contact.updateMany(
      { owner: { $exists: false } },
      { $set: { owner: user._id } }
    );
    if (modifiedCount) console.log(`Moved ${modifiedCount} older contacts into ${user.email}'s list.`);

    const existing = new Set(
      (await Contact.find({ owner: user._id, name: { $in: names } }, 'name')).map((c) => c.name)
    );
    const toAdd = contacts.filter((c) => !existing.has(c.name)).map((c) => ({ ...c, owner: user._id }));
    if (toAdd.length) await Contact.insertMany(toAdd);
    console.log(`Added ${toAdd.length} test contacts to ${user.email} (${existing.size} were already there).`);
  }

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(`Seeding failed: ${err.message}`);
  await mongoose.disconnect();
  process.exit(1);
});
