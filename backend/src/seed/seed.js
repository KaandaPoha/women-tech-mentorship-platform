const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const Availability = require('../models/Availability');
const Resource = require('../models/Resource');
const Booking = require('../models/Booking');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const Certificate = require('../models/Certificate');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Commission = require('../models/Commission');
const { connectDB } = require('../config/db');
const resourcesData = require('./resources.seed.json');
const { syncSampleMentors } = require('./syncSampleMentors');
const { topUpWallet, chargeBookingPayment, refundBookingPayment } = require('../services/wallet.service');
const { completeBooking } = require('../services/booking.service');

const DEMO_PASSWORD = 'password123';
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);
const daysFromNow = (n) => new Date(Date.now() + n * DAY);

const createPaidBooking = async (data) => {
  const booking = await Booking.create({ ...data, status: data.status || 'confirmed' });
  await chargeBookingPayment(booking);
  return booking;
};

const seedConversation = async (learner, mentor, entries, lastMessageAt) => {
  const conversation = await Conversation.create({
    learner: learner._id,
    mentor: mentor._id,
    lastMessageText: entries[entries.length - 1].text.slice(0, 200),
    lastMessageAt,
  });

  let createdAt = lastMessageAt.getTime() - entries.length * 15 * 60 * 1000;
  for (const entry of entries) {
    const sender = entry.sender === 'learner' ? learner : mentor;
    await Message.create({
      conversation: conversation._id,
      sender: sender._id,
      text: entry.text,
      readAt: entry.unread ? null : new Date(createdAt + 5 * 60 * 1000),
      createdAt: new Date(createdAt),
      updatedAt: new Date(createdAt),
    });
    createdAt += 15 * 60 * 1000;
  }

  return conversation;
};

const seedData = async () => {
  try {
    if (process.env.NODE_ENV === 'production') {
      console.error(
        'Refusing to seed with NODE_ENV=production: this script deletes every collection in the configured database.'
      );
      process.exit(1);
    }

    const conn = await connectDB();

    // Atlas' own Connect dialog hands you a string with no database name in it, and
    // MongoDB then reads and writes the database called "test" — which on a shared
    // cluster may already hold another project's data. Refuse rather than clear it.
    const databaseName = conn.connection.name;
    if (databaseName === 'test') {
      console.error(
        'Refusing to seed the default "test" database: the connection string names no database.\n' +
          'Add one before the "?" — for example .../empowerher?retryWrites=true&w=majority — and run again.'
      );
      process.exit(1);
    }

    console.log(`Target database: ${databaseName} on ${conn.connection.host}`);
    console.log(
      'Clearing existing collections in this database (users, mentors, bookings, wallets, chats, certificates)...'
    );
    await Promise.all([
      User.deleteMany({}),
      MentorProfile.deleteMany({}),
      Availability.deleteMany({}),
      Resource.deleteMany({}),
      Booking.deleteMany({}),
      Wallet.deleteMany({}),
      Transaction.deleteMany({}),
      Certificate.deleteMany({}),
      Conversation.deleteMany({}),
      Message.deleteMany({}),
      Commission.deleteMany({}),
    ]);

    await Commission.create({ key: 'default', platformFeePercent: 10 });

    console.log('Creating Admin...');
    const admin = await User.create({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'admin@womentech.org',
      password: DEMO_PASSWORD,
      role: 'admin',
      bio: 'Platform Administrator & Tech Pioneer',
    });

    console.log('Creating Sample Mentors...');
    const mentor1User = await User.create({
      firstName: 'Dr. Fei-Fei',
      lastName: 'Li',
      email: 'feifei@stanford.edu',
      password: DEMO_PASSWORD,
      role: 'mentor',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300',
      bio: 'Professor of Computer Science and Co-Director of Stanford Human-Centered AI Institute.',
    });

    await MentorProfile.create({
      user: mentor1User._id,
      headline: 'Professor of CS & AI Pioneer | Stanford University',
      expertise: ['Machine Learning', 'Computer Vision', 'Deep Learning'],
      domains: ['Artificial Intelligence', 'Academic Research', 'Healthcare AI'],
      preferredMentoringDomains: ['Research Guidance', 'Career Transition to AI', 'Women in STEM Leadership'],
      skills: ['Python', 'PyTorch', 'TensorFlow', 'Computer Vision', 'Deep Neural Networks'],
      company: 'Stanford HAI',
      jobTitle: 'Professor & Co-Director',
      yearsOfExperience: 22,
      hourlyRate: 0,
      currency: 'USD',
      languages: ['English', 'Mandarin'],
      about: 'Passionate about democratizing AI and supporting women researchers and engineers in cutting-edge computer vision and ethical AI.',
      averageRating: 5.0,
      totalReviews: 28,
      totalSessions: 35,
      isApproved: true,
      approvalStatus: 'approved',
      isActive: true,
      source: 'sample',
    });

    await Availability.create([
      { mentor: mentor1User._id, dayOfWeek: 2, startTime: '16:00', endTime: '18:00' },
      { mentor: mentor1User._id, dayOfWeek: 4, startTime: '15:00', endTime: '17:00' },
    ]);

    const mentor2User = await User.create({
      firstName: 'Margaret',
      lastName: 'Hamilton',
      email: 'margaret@apollo.org',
      password: DEMO_PASSWORD,
      role: 'mentor',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=300',
      bio: 'Software Engineering Director with deep expertise in systems resilience and scalable architectures.',
    });

    await MentorProfile.create({
      user: mentor2User._id,
      headline: 'Director of Systems Architecture | Mission Critical Software',
      expertise: ['Cloud Architecture', 'Distributed Systems', 'DevOps'],
      domains: ['Cloud Computing', 'Aerospace Tech', 'Enterprise Infrastructure'],
      preferredMentoringDomains: ['System Design', 'Senior Engineering Leadership', 'High Reliability Systems'],
      skills: ['Go', 'Kubernetes', 'AWS', 'Distributed Systems', 'Docker', 'Linux'],
      company: 'High-Scale Cloud Systems',
      jobTitle: 'Director of Software Engineering',
      yearsOfExperience: 18,
      hourlyRate: 40,
      currency: 'USD',
      languages: ['English'],
      about: 'Dedicated to helping mid-level software engineers break into senior architecture, distributed systems, and technical leadership roles.',
      averageRating: 4.9,
      totalReviews: 19,
      totalSessions: 24,
      isApproved: true,
      approvalStatus: 'approved',
      isActive: true,
      source: 'sample',
    });

    await Availability.create([
      { mentor: mentor2User._id, dayOfWeek: 1, startTime: '17:00', endTime: '19:00' },
      { mentor: mentor2User._id, dayOfWeek: 3, startTime: '18:00', endTime: '20:00' },
    ]);

    console.log('Creating Demo Mentor (Aisha Khan)...');
    const mentor3User = await User.create({
      firstName: 'Aisha',
      lastName: 'Khan',
      email: 'mentor.demo@womentech.org',
      password: DEMO_PASSWORD,
      role: 'mentor',
      avatar: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?auto=format&fit=crop&q=80&w=300',
      bio: 'Senior Applied Scientist at a product company, mentoring women moving from analytics into machine learning.',
    });

    await MentorProfile.create({
      user: mentor3User._id,
      headline: 'Senior Applied Scientist | ML for Consumer Products',
      expertise: ['Applied Machine Learning', 'Data Science', 'Career Mentoring'],
      domains: ['E-commerce', 'Consumer Products', 'Applied AI'],
      preferredMentoringDomains: ['Career Transition to ML', 'Interview Preparation', 'Portfolio Reviews'],
      skills: ['Python', 'SQL', 'scikit-learn', 'A/B Testing', 'Product Analytics'],
      company: 'BrightCart',
      jobTitle: 'Senior Applied Scientist',
      yearsOfExperience: 9,
      hourlyRate: 50,
      currency: 'USD',
      languages: ['English', 'Hindi'],
      about: 'I love helping analysts and early-career engineers make a practical, confident move into applied ML roles.',
      averageRating: 4.8,
      totalReviews: 12,
      totalSessions: 18,
      isApproved: true,
      approvalStatus: 'approved',
      isActive: true,
      source: 'sample',
    });

    await Availability.create([
      { mentor: mentor3User._id, dayOfWeek: 6, startTime: '10:00', endTime: '13:00' },
      { mentor: mentor3User._id, dayOfWeek: 6, startTime: '15:00', endTime: '18:00' },
      { mentor: mentor3User._id, dayOfWeek: 2, startTime: '16:00', endTime: '18:00' },
    ]);

    console.log('Creating Sample Learners...');
    const learner1 = await User.create({
      firstName: 'Maya',
      lastName: 'Lin',
      email: 'maya.learner@example.com',
      password: DEMO_PASSWORD,
      role: 'learner',
      bio: 'Aspiring Machine Learning Engineer with a passion for NLP and computer vision.',
      interests: ['Machine Learning', 'Computer Vision', 'Deep Learning'],
      skills: ['Python', 'Pandas', 'Basic PyTorch'],
      careerGoals: 'Transition from junior data analyst to machine learning engineer working on production vision models.',
      background: 'BS in Computer Science, 1 year experience as junior data analyst.',
    });

    const learner2 = await User.create({
      firstName: 'Priya',
      lastName: 'Sharma',
      email: 'priya.learner@example.com',
      password: DEMO_PASSWORD,
      role: 'learner',
      bio: 'Data analyst moving into applied ML and data science roles.',
      interests: ['Data Science', 'Machine Learning', 'Product Analytics'],
      skills: ['SQL', 'Python', 'Tableau'],
      careerGoals: 'Land a data science role at a product company and build strong ML project experience.',
      background: 'B.Com + 2 years experience as a business analyst.',
    });

    console.log('Syncing 55 Sample Mentors from dataset...');
    await syncSampleMentors({ log: true });

    console.log('Adding wallets and demo funds...');
    await Promise.all([
      topUpWallet(learner1._id, 250, { description: 'Welcome top-up (demo)' }),
      topUpWallet(learner2._id, 200, { description: 'Welcome top-up (demo)' }),
    ]);

    console.log('Seeding demo sessions...');
    const booking1 = await createPaidBooking({
      learner: learner1._id,
      mentor: mentor3User._id,
      date: daysFromNow(3),
      startTime: '10:00',
      endTime: '11:00',
      topic: 'Breaking into applied ML at product companies',
      message: 'I would love feedback on my resume and a 6-month plan to move from analytics into ML.',
      status: 'pending',
      amount: 50,
      currency: 'USD',
    });

    const booking2 = await createPaidBooking({
      learner: learner2._id,
      mentor: mentor3User._id,
      date: daysFromNow(5),
      startTime: '16:00',
      endTime: '17:00',
      topic: 'Portfolio review for data science roles',
      message: 'Can we review my GitHub projects and case-study write-up?',
      status: 'pending',
      amount: 50,
      currency: 'USD',
    });

    const booking3 = await Booking.create({
      learner: learner1._id,
      mentor: mentor1User._id,
      date: daysAgo(20),
      startTime: '16:00',
      endTime: '17:00',
      topic: 'Research roadmap: computer vision for healthcare',
      message: 'I want to plan a research project on chest X-ray anomaly detection.',
      status: 'confirmed',
      amount: 0,
      currency: 'USD',
    });
    await completeBooking(booking3);

    const booking4 = await createPaidBooking({
      learner: learner1._id,
      mentor: mentor2User._id,
      date: daysAgo(12),
      startTime: '17:00',
      endTime: '18:00',
      topic: 'System design mock interview',
      message: 'Mock interview for a backend/platform engineering role.',
      status: 'confirmed',
      amount: 40,
      currency: 'USD',
    });
    await completeBooking(booking4);

    await Booking.create({
      learner: learner2._id,
      mentor: mentor1User._id,
      date: daysFromNow(7),
      startTime: '15:00',
      endTime: '16:00',
      topic: 'Navigating a PhD vs industry research career',
      message: 'I am deciding between a PhD program and an industry research role.',
      status: 'pending',
      amount: 0,
      currency: 'USD',
    });

    const booking6 = await createPaidBooking({
      learner: learner1._id,
      mentor: mentor3User._id,
      date: daysAgo(6),
      startTime: '10:00',
      endTime: '11:00',
      topic: 'Debugging my first ML capstone project',
      message: 'My image classifier is overfitting — would love a review of my pipeline.',
      status: 'confirmed',
      amount: 50,
      currency: 'USD',
    });
    await completeBooking(booking6);

    // A paid booking that was cancelled and refunded to the learner.
    const booking7 = await Booking.create({
      learner: learner2._id,
      mentor: mentor2User._id,
      date: daysAgo(4),
      startTime: '18:00',
      endTime: '19:00',
      topic: 'Kubernetes fundamentals for data applications',
      message: 'Career switch question about platform/data infrastructure.',
      status: 'confirmed',
      amount: 40,
      currency: 'USD',
    });
    await chargeBookingPayment(booking7);
    booking7.status = 'cancelled';
    booking7.cancelledBy = learner2._id;
    booking7.cancellationReason = 'Schedule conflict — will rebook next week.';
    await booking7.save();
    await refundBookingPayment(booking7);

    const booking8 = await createPaidBooking({
      learner: learner2._id,
      mentor: mentor3User._id,
      date: daysAgo(2),
      startTime: '16:00',
      endTime: '17:00',
      topic: 'Interview prep: SQL and analytics case studies',
      message: 'Preparing for a data science onsite next month.',
      status: 'confirmed',
      amount: 50,
      currency: 'USD',
    });
    await completeBooking(booking8);

    // Backdate certificates to their session dates for realism.
    await Certificate.updateMany(
      { certificateId: { $exists: true } },
      [{ $set: { issuedAt: { $add: ['$sessionDate', 60 * 60 * 1000] } } }]
    );

    console.log('Seeding conversations and messages...');
    await seedConversation(
      learner1,
      mentor1User,
      [
        {
          sender: 'mentor',
          text: 'Hi Maya! Looking forward to our research roadmap session. Could you share your current project abstract?',
        },
        {
          sender: 'learner',
          text: 'Hi Dr. Li! Yes — I am working on chest X-ray anomaly detection with a small labelled dataset of about 900 images.',
        },
        {
          sender: 'mentor',
          text: 'That is a great fit for transfer learning. Bring your dataset size and compute budget and we will shape a plan together.',
        },
        {
          sender: 'learner',
          text: 'Perfect, I will prepare a short slide deck. Thank you!',
          unread: true,
        },
      ],
      daysAgo(1)
    );

    await seedConversation(
      learner1,
      mentor3User,
      [
        {
          sender: 'learner',
          text: 'Hi Aisha! I just requested a session about breaking into applied ML — thank you for considering it!',
        },
        {
          sender: 'mentor',
          text: 'Happy to help, Maya! Send over your resume and the roles you are targeting before we meet.',
        },
        {
          sender: 'learner',
          text: 'Sending them now. I would love feedback on positioning my capstone project.',
          unread: true,
        },
      ],
      daysAgo(0)
    );

    await seedConversation(
      learner2,
      mentor3User,
      [
        {
          sender: 'learner',
          text: 'Hi Aisha, excited about the portfolio review. Should I bring the Tableau dashboards too?',
        },
        {
          sender: 'mentor',
          text: 'Yes please! And a short summary of the impact metrics for each project.',
          unread: true,
        },
      ],
      daysAgo(1)
    );

    await seedConversation(
      learner2,
      mentor2User,
      [
        {
          sender: 'learner',
          text: 'Thanks for the quick reply about rescheduling — happy to move to next week.',
        },
        {
          sender: 'mentor',
          text: 'No problem at all. Once you are ready, send a new booking request and I will confirm.',
        },
      ],
      daysAgo(4)
    );

    console.log('Seeding Resources...');
    const formattedResources = resourcesData.map((res) => ({
      ...res,
      addedBy: admin._id,
    }));
    await Resource.insertMany(formattedResources);

    console.log('Database seeded successfully!');
    console.log('\n=========================================================');
    console.log(' DEMO LOGINS — password for all accounts: password123');
    console.log('=========================================================');
    console.log(' Admin            : admin@womentech.org');
    console.log(' Learner (Maya)   : maya.learner@example.com   [wallet $110, 3 certificates, unread chats]');
    console.log(' Learner (Priya)  : priya.learner@example.com  [wallet $100, 1 certificate, pending chat]');
    console.log(' Mentor (Aisha)   : mentor.demo@womentech.org  [2 pending requests, earnings $90]');
    console.log(' Mentor (Fei-Fei) : feifei@stanford.edu        [free sessions, 1 pending request]');
    console.log(' Mentor (Margaret): margaret@apollo.org        [earnings $36, one refunded session]');
    console.log(' Sample mentors   : men-001@sample.empowerher.org ... (password: SampleMentor#2026!)');
    console.log('=========================================================');
    console.log(' Bookings seeded  : pending demo requests:');
    console.log(`   - ${booking1.topic} (Maya -> Aisha)`);
    console.log(`   - ${booking2.topic} (Priya -> Aisha)`);
    console.log(`   - ${booking7.cancelledBy ? 'Cancelled/refunded session visible to Priya and Margaret' : ''}`);
    console.log('=========================================================\n');

    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  seedData();
}

module.exports = seedData;
