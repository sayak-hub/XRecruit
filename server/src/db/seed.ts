import bcrypt from 'bcryptjs';
import { db, CAMPUSES, STREAMS } from './connection.js';
import { seedTrainings } from './seedTrainings.js';

const H = 36e5, D = 24 * H;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();

export function seed() {
  db.exec(`DELETE FROM training_registrations; DELETE FROM trainings; DELETE FROM aptitude_scores; DELETE FROM notifications; DELETE FROM interviews; DELETE FROM status_history; DELETE FROM applications; DELETE FROM drives; DELETE FROM student_profiles; DELETE FROM users; DELETE FROM sqlite_sequence;`);
  const hash = bcrypt.hashSync('xime123', 8);
  const addUser = db.prepare('INSERT INTO users (email, password_hash, name, role, campus) VALUES (?,?,?,?,?)');
  const addProfile = db.prepare('INSERT INTO student_profiles (user_id, roll_no, campus, stream, work_exp_months, cgpa, phone) VALUES (?,?,?,?,?,?,?)');

  const tpo = Number(addUser.run('tpo@xime.edu.in', hash, 'Meera Nair (Placement Office)', 'tpo', null).lastInsertRowid);
  for (const c of CAMPUSES) addUser.run(`coordinator.${c.toLowerCase()}@xime.edu.in`, hash, `${c} Campus Coordinator`, 'coordinator', c);

  const first = ['Aarav', 'Diya', 'Rohan', 'Ananya', 'Kabir', 'Isha', 'Vikram', 'Neha', 'Arjun', 'Sneha', 'Rahul', 'Pooja', 'Karthik', 'Divya', 'Siddharth', 'Meghna', 'Harsh', 'Lakshmi', 'Nikhil', 'Fatima', 'Varun', 'Anjali', 'Gokul', 'Reshma'];
  const last = ['Menon', 'Iyer', 'Sharma', 'Pillai', 'Reddy', 'Nair', 'Gupta', 'Das', 'Krishnan', 'Joseph', 'Rao', 'Thomas'];
  const students: number[] = [];
  const demo = Number(addUser.run('student@xime.edu.in', hash, 'Sayak Chakraborty', 'student', 'Bengaluru').lastInsertRowid);
  addProfile.run(demo, 'B26-000', 'Bengaluru', 'Marketing', 24, 7.8, '9800000000');
  students.push(demo);
  first.forEach((f, i) => {
    const campus = CAMPUSES[i % 3], stream = STREAMS[i % STREAMS.length];
    const name = `${f} ${last[(i * 5) % last.length]}`;
    const id = Number(addUser.run(`${f.toLowerCase()}${i}@xime.edu.in`, hash, name, 'student', campus).lastInsertRowid);
    addProfile.run(id, `${campus[0]}26-${String(i + 1).padStart(3, '0')}`, campus, stream, (i * 7) % 40, +(6.4 + ((i * 37) % 28) / 10).toFixed(1), `98${String(10000000 + i * 12345).slice(0, 8)}`);
    students.push(id);
  });

  const addDrive = db.prepare(`INSERT INTO drives (company, role, location, ctc, description, opens_at, deadline, drive_date, min_cgpa, min_work_exp_months, streams, campuses, form_fields, completed, created_by, apply_link) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const drive = (o: any) => Number(addDrive.run(o.company, o.role, o.location, o.ctc, o.description, at(o.opens), at(o.deadline), at(o.date), o.cgpa ?? 0, o.exp ?? 0, JSON.stringify(o.streams ?? []), JSON.stringify(o.campuses ?? []), JSON.stringify(o.fields ?? []), o.completed ? 1 : 0, tpo, o.apply_link ?? null).lastInsertRowid);
  const why = [{ label: 'Why do you want this role?', required: true }];
  const d = {
    hul: drive({ company: 'Hindustan Unilever', role: 'Management Trainee', location: 'Mumbai', ctc: '18 LPA', description: 'Two-year leadership programme across brand, sales and supply chain. Rotations start in the first month, with a field sales stint.\nWhat you will do: run a brand or sales project within your first 90 days, work with distributors and retailers in the field, and present results to senior managers.\nWhat we look for: strong communication, analytical thinking with Excel, comfort with market research and customer insights, and leadership of a team or student body.', opens: -5 * D, deadline: 20 * H, date: 7 * D, cgpa: 7, streams: ['Marketing', 'Operations'], fields: why, apply_link: 'https://docs.google.com/forms/d/e/1FAIpQLSdemoHULManagementTrainee/viewform' }),
    del: drive({ company: 'Deloitte', role: 'Business Analyst', location: 'Hyderabad', ctc: '12 LPA', description: 'Join the analytics practice to build dashboards and decision models for banking and retail clients.\nWhat you will do: gather requirements from client stakeholders, clean and analyse data with SQL and Python, build Power BI dashboards, and present findings to the client team.\nWhat we look for: strong Excel and SQL, a working knowledge of Power BI or Tableau, statistics basics, clear written and spoken communication, and interest in banking or retail problems.', opens: -4 * D, deadline: 40 * H, date: 8 * D, cgpa: 7.5, streams: ['Business Analytics', 'IT & Systems', 'Finance'], fields: [{ label: 'Tools you have used (SQL, Power BI, Python)', required: true }], apply_link: 'https://forms.gle/demoDeloitteBusinessAnalyst' }),
    hdfc: drive({ company: 'HDFC Bank', role: 'Relationship Manager', location: 'Bengaluru', ctc: '9 LPA', description: 'Manage a portfolio of premium customers and grow wealth and lending products.\nWhat you will do: build long-term relationships with premium customers, cross-sell wealth, investment and lending products, and meet quarterly revenue and retention targets.\nWhat we look for: sales aptitude, customer focus, knowledge of banking and investment products, and compliance awareness (KYC).', opens: -2 * D, deadline: 5 * D, date: 10 * D, streams: ['Finance', 'Marketing'], fields: [{ label: 'Preferred city', required: false }] }),
    amz: drive({ company: 'Amazon', role: 'Operations Manager', location: 'Chennai', ctc: '22 LPA', description: 'Lead a fulfilment centre shift of 150+ associates. Own safety, throughput and cost targets.\nWhat you will do: plan daily operations, improve processes with lean methods, track inventory and vendor performance, and coach team leads.\nWhat we look for: leadership of large teams, supply chain and logistics basics, process improvement, Excel for reporting, and calm decision making under pressure.', opens: -1 * D, deadline: 6 * D, date: 12 * D, cgpa: 7, exp: 12, streams: ['Operations'], campuses: ['Bengaluru', 'Chennai'], fields: why }),
    inf: drive({ company: 'Infosys', role: 'Technology Consultant', location: 'Pune', ctc: '11 LPA', description: 'Consult on digital transformation programmes with a mix of client-facing and delivery work.\nWhat you will do: map client processes, support ERP and cloud implementations, manage project timelines, and report progress to stakeholders.\nWhat we look for: consulting mindset, project management, SQL or Python basics, strong presentation skills with PowerPoint, and teamwork.', opens: -1 * D, deadline: 9 * D, date: 14 * D, streams: ['IT & Systems', 'Business Analytics'], campuses: ['Bengaluru', 'Kochi'], fields: [] }),
    tata: drive({ company: 'Tata Motors', role: 'Sales Manager', location: 'Pune', ctc: '14 LPA', description: 'Drive dealer network sales and channel strategy for the passenger vehicles business.\nWhat you will do: grow sales through dealers, plan regional marketing campaigns, track targets and pricing, and analyse competitor activity.\nWhat we look for: sales and marketing skills, market research, negotiation, data analysis in Excel, and willingness to travel.', opens: 3 * D, deadline: 10 * D, date: 15 * D, cgpa: 6.5, streams: ['Marketing'], fields: why }),
    acc: drive({ company: 'Accenture Strategy', role: 'Strategy Analyst', location: 'Gurugram', ctc: '20 LPA', description: 'Work on growth strategy and operating model engagements for global clients.\nWhat you will do: build business cases and financial models, run market research, and present recommendations to client leadership.\nWhat we look for: structured problem solving, Excel and financial modelling, strong PowerPoint and communication skills, and prior work experience.', opens: 5 * D, deadline: 12 * D, date: 18 * D, cgpa: 8, exp: 24, fields: why }),
    flip: drive({ company: 'Flipkart', role: 'Category Manager', location: 'Bengaluru', ctc: '24 LPA', description: 'Own category P&L, vendor relationships and assortment for a fast growing vertical.', opens: -10 * D, deadline: -3 * D, date: 2 * D, cgpa: 7, streams: ['Marketing', 'Operations', 'Business Analytics'], fields: why }),
    icici: drive({ company: 'ICICI Prudential', role: 'Investment Analyst', location: 'Mumbai', ctc: '13 LPA', description: 'Support equity research and portfolio construction for the asset management arm.', opens: -9 * D, deadline: -2 * D, date: 3 * D, cgpa: 7.2, streams: ['Finance'], fields: [] }),
    asian: drive({ company: 'Asian Paints', role: 'Sales & Marketing Trainee', location: 'Mumbai', ctc: '10 LPA', description: 'Field and brand rotation for decorative paints.', opens: -40 * D, deadline: -30 * D, date: -25 * D, completed: true, streams: ['Marketing'], fields: [] }),
    mahi: drive({ company: 'Mahindra Finance', role: 'Credit Analyst', location: 'Chennai', ctc: '8 LPA', description: 'Assess rural and semi-urban credit proposals.', opens: -35 * D, deadline: -26 * D, date: -20 * D, completed: true, streams: ['Finance'], fields: [] }),
  };

  const addApp = db.prepare('INSERT INTO applications (drive_id, student_id, status, answers, applied_at) VALUES (?,?,?,?,?)');
  const addHist = db.prepare('INSERT INTO status_history (application_id, status, changed_at) VALUES (?,?,?)');
  const addInt = db.prepare('INSERT INTO interviews (application_id, kind, campus, start_at, end_at, panel, link) VALUES (?,?,?,?,?,?,?)');
  const order = ['Applied', 'Shortlisted', 'Aptitude', 'PI', 'Selected'];
  const apply = (driveId: number, studentId: number, status: string, daysAgo: number) => {
    const id = Number(addApp.run(driveId, studentId, status, JSON.stringify({ 'Why do you want this role?': 'I want to build a career here and my past work matches the role.' }), at(-daysAgo * D)).lastInsertRowid);
    const upto = status === 'Rejected' ? 1 : order.indexOf(status) + 1;
    order.slice(0, upto).forEach((s, i) => addHist.run(id, s, at(-(daysAgo - i * 0.5) * D)));
    if (status === 'Rejected') addHist.run(id, 'Rejected', at(-(daysAgo - 1) * D));
    return id;
  };
  const eligible = (dr: any, s: number) => true;
  const spread = ['Applied', 'Applied', 'Shortlisted', 'Shortlisted', 'Aptitude', 'PI', 'Selected', 'Rejected'];

  // Open drives: applicants, statuses still Applied
  students.slice(1, 9).forEach((s, i) => apply(d.hul, s, 'Applied', 1 + (i % 3)));
  students.slice(3, 10).forEach((s, i) => apply(d.del, s, 'Applied', 1 + (i % 2)));
  students.slice(5, 11).forEach((s, i) => apply(d.hdfc, s, 'Applied', 1));
  apply(d.hdfc, demo, 'Applied', 1);

  // Flipkart, in process
  const flipApps: Record<number, number> = {};
  students.slice(0, 13).forEach((s, i) => { flipApps[s] = apply(d.flip, s, i === 0 ? 'PI' : spread[i % spread.length], 8 - (i % 4)); });
  addInt.run(flipApps[demo], 'Aptitude', 'Bengaluru', at(-1 * D), at(-1 * D + 90 * 6e4), 'Online proctored', 'https://assess.example.com/flipkart');
  addInt.run(flipApps[demo], 'PI', 'Bengaluru', at(2 * D + 10 * H - (Date.now() % D)), at(2 * D + 10 * H - (Date.now() % D) + 45 * 6e4), 'R. Kulkarni, S. Dey', null);

  // ICICI, in process, with a clashing PI slot for the demo student
  const ic = apply(d.icici, demo, 'Shortlisted', 6);
  students.slice(1, 9).forEach((s, i) => apply(d.icici, s, spread[(i + 2) % spread.length], 7 - (i % 3)));
  const clashStart = new Date(Date.now() + 2 * D + 10 * H - (Date.now() % D) + 20 * 6e4);
  addInt.run(ic, 'PI', 'Bengaluru', clashStart.toISOString(), new Date(+clashStart + 45 * 6e4).toISOString(), 'A. Mehta', null);
  db.prepare('UPDATE applications SET status = ? WHERE id = ?').run('PI', ic);
  addHist.run(ic, 'Aptitude', at(-3 * D)); addHist.run(ic, 'PI', at(-1 * D));

  // Completed drives
  students.slice(0, 14).forEach((s, i) => apply(d.asian, s, i === 0 ? 'Rejected' : ['Selected', 'Rejected', 'Selected', 'Rejected'][i % 4], 38 - (i % 5)));
  students.slice(2, 12).forEach((s, i) => apply(d.mahi, s, ['Selected', 'Rejected', 'Rejected'][i % 3], 33 - (i % 4)));

  seedTrainings();
  console.log('Seeded demo data. All demo passwords are: xime123');
}

if (process.argv[1]?.endsWith('seed.ts')) seed();
