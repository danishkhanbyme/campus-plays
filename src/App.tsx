import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "./firebase";
import AuthModal from "./AuthModal";

import { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import type { ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars, Box, Cylinder, Sphere, Torus } from '@react-three/drei';
import type { Group } from 'three';
import EndlessRunner from './EndlessRunner';
import SkyBackground from './SkyBackground';
import MathSolver from './MathSolver';
import LudoGame from './LudoGame';
import ApexCarGame from './CarGames';
import {
  Trophy, Footprints, Home, Volume2, VolumeX, Sun, Moon, ArrowLeft, RotateCcw,
  CheckCircle2, XCircle, Play, Pause, Square, Sparkles, BookOpen, Scale, Award,
  Globe, Clock, FlaskConical, Calculator, Cpu, Gamepad2, Car, CircleDot, Gem,
  Lock, Shuffle, Heart, ChevronLeft, ChevronRight, Zap, Star, RefreshCw,
} from 'lucide-react';

type AppMode = 'home' | 'quiz' | 'games' | 'fitness';
type ThemeMode = 'dark' | 'light';
type TopQuizCategory = 'education' | 'sports' | 'politics';
type EduSubject = 'science' | 'maths' | 'history' | 'geography' | 'cs' | 'gk';
type GameId = 'candy' | 'bubble' | 'car';
type QTuple = readonly [string, readonly [string, string, string, string], number, 'S' | 'C'];

interface SubjectMeta {
  title: string;
  desc: string;
  icon: ReactNode;
  accent: string;
  badgeDark: string;
  badgeLight: string;
  cardDark: string;
  cardLight: string;
  glow: string;
  questions: readonly QTuple[];
}

interface ProgressState {
  candy: number;
  bubble: number;
  car: number;
  bestQuiz: Record<string, number>;
}

const PROGRESS_KEY = 'campus_blitz_progress_v4';
const THEME_KEY = 'campus_blitz_theme_v4';
const TOTAL_LEVELS = 50;

const EDU_SUBJECTS: Record<EduSubject, SubjectMeta> = {
  gk: {
    title: 'General Knowledge',
    desc: 'World, India & Current Affairs',
    icon: <Globe className="h-5 w-5 text-amber-400" />,
    accent: 'text-amber-400',
    badgeDark: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
    badgeLight: 'bg-amber-100 text-amber-800 border-amber-300',
    cardDark: 'from-amber-950/75 via-slate-900 to-slate-950 border-amber-400/25',
    cardLight: 'from-amber-50 via-white to-yellow-50 border-amber-200',
    glow: 'radial-gradient(circle at 75% 25%, rgba(245,158,11,0.35), transparent 60%)',
    questions: [
      ['Which is the largest ocean on Earth?', ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'], 2, 'S'],
      ['Who is known as the Father of the Indian Constitution?', ['Mahatma Gandhi', 'Dr. B. R. Ambedkar', 'Jawaharlal Nehru', 'Sardar Patel'], 1, 'S'],
      ['What is the currency of Japan?', ['Won', 'Yuan', 'Yen', 'Ringgit'], 2, 'S'],
      ['Which planet is known as the Red Planet?', ['Venus', 'Mars', 'Jupiter', 'Saturn'], 1, 'S'],
      ['In which year did India gain independence?', ['1945', '1946', '1947', '1950'], 2, 'S'],
      ['Which gas do plants absorb from the atmosphere?', ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'], 2, 'S'],
      ['What is the capital of Australia?', ['Sydney', 'Melbourne', 'Canberra', 'Perth'], 2, 'S'],
      ['Which is the longest river in the world?', ['Amazon', 'Nile', 'Ganga', 'Yangtze'], 1, 'S'],
    ],
  },
  science: {
    title: 'Science',
    desc: 'Physics, Chemistry & Biology (School to College).',
    icon: <FlaskConical className="h-5 w-5 text-cyan-400" />,
    accent: 'text-cyan-400',
    badgeDark: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/30',
    badgeLight: 'bg-cyan-100 text-cyan-800 border-cyan-300',
    cardDark: 'from-cyan-950/75 via-slate-900 to-slate-950 border-cyan-400/25',
    cardLight: 'from-cyan-50 via-white to-sky-50 border-cyan-200',
    glow: 'radial-gradient(circle at 75% 25%, rgba(6,182,212,0.35), transparent 60%)',
    questions: [
      ['What is the SI unit of electrical resistance?', ['Volt', 'Ampere', 'Ohm', 'Watt'], 2, 'S'],
      ['Powerhouse of the cell?', ['Nucleus', 'Mitochondria', 'Ribosome', 'Lysosome'], 1, 'S'],
      ['Chemical symbol for Gold?', ['Gd', 'Go', 'Ag', 'Au'], 3, 'S'],
      ['Gas absorbed in photosynthesis?', ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], 2, 'S'],
      ['Boiling point of water at sea level?', ['90°C', '95°C', '100°C', '105°C'], 2, 'S'],
      ['Largest planet in our Solar System?', ['Mars', 'Saturn', 'Earth', 'Jupiter'], 3, 'S'],
      ['SI unit of force?', ['Joule', 'Newton', 'Pascal', 'Watt'], 1, 'S'],
      ['Universal donor blood group (RBC)?', ['A+', 'B+', 'AB+', 'O−'], 3, 'S'],
      ['Bones in an adult human body?', ['196', '206', '216', '226'], 1, 'S'],
      ['Acid naturally found in lemon juice?', ['Acetic', 'Citric', 'Lactic', 'Sulfuric'], 1, 'S'],
      ['Speed of light in vacuum?', ['3×10⁶ m/s', '3×10⁸ m/s', '3×10⁵ m/s', '3×10¹⁰ m/s'], 1, 'C'],
      ['Induced EMF opposes its cause?', ['Ohm’s Law', 'Boyle’s Law', 'Lenz’s Law', 'Snell’s Law'], 2, 'C'],
      ['Avogadro’s constant (approx)?', ['6.022×10²³', '3.14×10²³', '1.602×10⁻¹⁹', '9.81×10²³'], 0, 'C'],
      ['Molecule carrying genetic instructions?', ['ATP', 'DNA', 'NADH', 'Hemoglobin'], 1, 'C'],
      ['Thermodynamic measure of disorder?', ['Enthalpy', 'Entropy', 'Viscosity', 'Capacitance'], 1, 'C'],
      ['pH of neutral water at 25°C?', ['0', '5', '7', '14'], 2, 'C'],
      ['Subatomic particle with no charge?', ['Proton', 'Electron', 'Neutron', 'Positron'], 2, 'C'],
      ['Salivary enzyme digesting starch?', ['Pepsin', 'Amylase', 'Lipase', 'Trypsin'], 1, 'C'],
      ['Most electronegative element?', ['Oxygen', 'Chlorine', 'Fluorine', 'Nitrogen'], 2, 'C'],
      ['In E = hν, ν represents?', ['Velocity', 'Frequency', 'Mass', 'Pressure'], 1, 'C'],
    ],
  },
  maths: {
    title: 'Mathematics',
    desc: 'Arithmetic, geometry, algebra, calculus & probability.',
    icon: <Calculator className="h-5 w-5 text-violet-400" />,
    accent: 'text-violet-400',
    badgeDark: 'bg-violet-500/20 text-violet-200 border-violet-400/30',
    badgeLight: 'bg-violet-100 text-violet-800 border-violet-300',
    cardDark: 'from-violet-950/75 via-slate-900 to-slate-950 border-violet-400/25',
    cardLight: 'from-violet-50 via-white to-indigo-50 border-violet-200',
    glow: 'radial-gradient(circle at 75% 25%, rgba(139,92,246,0.35), transparent 60%)',
    questions: [
      ['What is 15% of 200?', ['20', '25', '30', '35'], 2, 'S'],
      ['Sum of angles in a triangle?', ['90°', '180°', '270°', '360°'], 1, 'S'],
      ['Which is a prime number?', ['9', '15', '17', '21'], 2, 'S'],
      ['Square root of 144?', ['10', '11', '12', '14'], 2, 'S'],
      ['If 3x + 5 = 20, what is x?', ['3', '4', '5', '6'], 2, 'S'],
      ['Area of a circle of radius r?', ['2πr', 'πr²', 'πd²', '4πr²'], 1, 'S'],
      ['What is 2⁵?', ['16', '24', '32', '64'], 2, 'S'],
      ['Pythagoras’ theorem:', ['a+b=c', 'a²+b²=c²', 'a²−b²=c', 'ab=c²'], 1, 'S'],
      ['Perimeter of a square (side 7 cm)?', ['14 cm', '21 cm', '28 cm', '49 cm'], 2, 'S'],
      ['LCM of 6 and 8?', ['12', '16', '24', '48'], 2, 'S'],
      ['Derivative of sin(x)?', ['−sin(x)', 'cos(x)', '−cos(x)', 'tan(x)'], 1, 'C'],
      ['Value of log₁₀(1000)?', ['2', '3', '10', '100'], 1, 'C'],
      ['Determinant of 2×2 identity matrix?', ['0', '1', '2', '−1'], 1, 'C'],
      ['Value of i² in complex numbers?', ['1', '0', '−1', 'i'], 2, 'C'],
      ['Value of 5! (5 factorial)?', ['25', '60', '120', '720'], 2, 'C'],
      ['Integral of 2x dx?', ['x² + C', '2x² + C', 'x + C', '2 + C'], 0, 'C'],
      ['Limit of sin(x)/x as x → 0?', ['0', '1', '∞', '−1'], 1, 'C'],
      ['Always true trig identity?', ['sin²−cos²=1', 'sin²+cos²=1', 'tan²+sec²=1', 'sin+cos=1'], 1, 'C'],
      ['Independent A & B: P(A∩B) =', ['P(A)+P(B)', 'P(A)×P(B)', 'P(A)−P(B)', 'P(A)/P(B)'], 1, 'C'],
      ['Sum of first n natural numbers?', ['n(n+1)/2', 'n²', 'n(n−1)/2', '2n+1'], 0, 'C'],
    ],
  },
  history: {
    title: 'History',
    desc: 'Ancient eras, Indian freedom struggle & world history.',
    icon: <Clock className="h-5 w-5 text-fuchsia-400" />,
    accent: 'text-fuchsia-400',
    badgeDark: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/30',
    badgeLight: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
    cardDark: 'from-fuchsia-950/75 via-slate-900 to-slate-950 border-fuchsia-400/25',
    cardLight: 'from-fuchsia-50 via-white to-pink-50 border-fuchsia-200',
    glow: 'radial-gradient(circle at 75% 25%, rgba(217,70,239,0.32), transparent 60%)',
    questions: [
      ['Year India gained independence?', ['1945', '1946', '1947', '1950'], 2, 'S'],
      ['Who wrote "Jana Gana Mana"?', ['Tagore', 'Bankim Chandra', 'Sarojini Naidu', 'Nazrul Islam'], 0, 'S'],
      ['Mughal emperor who built Taj Mahal?', ['Akbar', 'Jahangir', 'Shah Jahan', 'Aurangzeb'], 2, 'S'],
      ['Year World War II ended?', ['1940', '1945', '1950', '1939'], 1, 'S'],
      ['"Give me blood, I will give you freedom":', ['Bhagat Singh', 'Subhas Bose', 'Gandhi', 'Tilak'], 1, 'S'],
      ['Sea route from Europe to India (1498)?', ['Vasco da Gama', 'Marco Polo', 'Columbus', 'Magellan'], 0, 'S'],
      ['1930 march against salt tax?', ['Quit India', 'Khilafat', 'Dandi March', 'Non-Cooperation'], 2, 'S'],
      ['Founder of Maurya Empire?', ['Ashoka', 'Chandragupta Maurya', 'Harsha', 'Akbar'], 1, 'S'],
      ['Year the RMS Titanic sank?', ['1908', '1912', '1916', '1920'], 1, 'S'],
      ['First PM of independent India?', ['Nehru', 'Rajendra Prasad', 'Sardar Patel', 'Shastri'], 0, 'S'],
      ['Battle of Plassey year?', ['1757', '1764', '1857', '1657'], 0, 'C'],
      ['First emperor of Rome?', ['Julius Caesar', 'Augustus', 'Nero', 'Marcus Aurelius'], 1, 'C'],
      ['Treaty ending World War I (1919)?', ['Paris', 'Versailles', 'Vienna', 'Yalta'], 1, 'C'],
      ['Year French Revolution began?', ['1776', '1789', '1815', '1848'], 1, 'C'],
      ['Harappan site with famous dockyard?', ['Harappa', 'Mohenjo-daro', 'Lothal', 'Kalibangan'], 2, 'C'],
      ['Permanent Settlement in Bengal (1793)?', ['Dalhousie', 'Cornwallis', 'Curzon', 'Wellesley'], 1, 'C'],
      ['Year the Berlin Wall fell?', ['1979', '1983', '1986', '1989'], 3, 'C'],
      ['President of 1929 Lahore Congress?', ['Gandhi', 'Jawaharlal Nehru', 'C. R. Das', 'Motilal Nehru'], 1, 'C'],
      ['Early Great Wall Chinese dynasty?', ['Qin', 'Song', 'Yuan', 'Qing'], 0, 'C'],
      ['Author of "Arthashastra"?', ['Kalidasa', 'Kautilya (Chanakya)', 'Aryabhata', 'Panini'], 1, 'C'],
    ],
  },
  geography: {
    title: 'Geography',
    desc: 'Continents, oceans, Indian geography & earth science.',
    icon: <Globe className="h-5 w-5 text-sky-400" />,
    accent: 'text-sky-400',
    badgeDark: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
    badgeLight: 'bg-sky-100 text-sky-800 border-sky-300',
    cardDark: 'from-sky-950/75 via-slate-900 to-slate-950 border-sky-400/25',
    cardLight: 'from-sky-50 via-white to-blue-50 border-sky-200',
    glow: 'radial-gradient(circle at 75% 25%, rgba(14,165,233,0.35), transparent 60%)',
    questions: [
      ['Largest continent by area?', ['Africa', 'North America', 'Asia', 'Antarctica'], 2, 'S'],
      ['Deepest ocean on Earth?', ['Atlantic', 'Indian', 'Pacific', 'Arctic'], 2, 'S'],
      ['Highest peak above sea level?', ['K2', 'Kangchenjunga', 'Mount Everest', 'Lhotse'], 2, 'S'],
      ['Capital of West Bengal?', ['Kolkata', 'Siliguri', 'Durgapur', 'Asansol'], 0, 'S'],
      ['Largest hot desert?', ['Gobi', 'Thar', 'Sahara', 'Kalahari'], 2, 'S'],
      ['Capital of Japan?', ['Osaka', 'Kyoto', 'Tokyo', 'Nagoya'], 2, 'S'],
      ['"Land of Five Rivers" in India?', ['Haryana', 'Punjab', 'Assam', 'Gujarat'], 1, 'S'],
      ['Divides North & South Hemispheres?', ['Prime Meridian', 'Cancer', 'Equator', 'Date Line'], 2, 'S'],
      ['Smallest continent by area?', ['Australia', 'Europe', 'South America', 'Antarctica'], 0, 'S'],
      ['"Land of the Rising Sun"?', ['China', 'Japan', 'Thailand', 'South Korea'], 1, 'S'],
      ['Sundarbans river delta?', ['Godavari', 'Ganga-Brahmaputra', 'Narmada', 'Krishna'], 1, 'C'],
      ['Strait between Europe & Africa?', ['Bering', 'Palk', 'Hormuz', 'Gibraltar'], 3, 'C'],
      ['Layer hosting most weather?', ['Stratosphere', 'Troposphere', 'Mesosphere', 'Thermosphere'], 1, 'C'],
      ['Deepest oceanic trench?', ['Java', 'Puerto Rico', 'Mariana', 'Tonga'], 2, 'C'],
      ['Mountains dividing Europe & Asia?', ['Urals', 'Andes', 'Rockies', 'Alps'], 0, 'C'],
      ['Best Indian soil for cotton?', ['Alluvial', 'Black (Regur)', 'Laterite', 'Peaty'], 1, 'C'],
      ['Warm current off Western Europe?', ['Labrador', 'Gulf Stream', 'Humboldt', 'Benguela'], 1, 'C'],
      ['Latitude of Tropic of Cancer?', ['23.5° N', '23.5° S', '66.5° N', '0°'], 0, 'C'],
      ['Largest island on Earth?', ['Madagascar', 'Borneo', 'Greenland', 'Sumatra'], 2, 'C'],
      ['Instrument for air pressure?', ['Anemometer', 'Barometer', 'Hygrometer', 'Seismograph'], 1, 'C'],
    ],
  },
  cs: {
    title: 'Computer Science',
    desc: 'Basics, web dev, DSA, DBMS, OS & automation.',
    icon: <Cpu className="h-5 w-5 text-indigo-400" />,
    accent: 'text-indigo-400',
    badgeDark: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
    badgeLight: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    cardDark: 'from-indigo-950/75 via-slate-900 to-slate-950 border-indigo-400/25',
    cardLight: 'from-indigo-50 via-white to-slate-50 border-indigo-200',
    glow: 'radial-gradient(circle at 75% 25%, rgba(99,102,241,0.35), transparent 60%)',
    questions: [
      ['CPU stands for?', ['Central Processing Unit', 'Core Power Unit', 'Control Utility', 'Compute Unit'], 0, 'S'],
      ['RAM stands for?', ['Read Access', 'Random Access Memory', 'Rapid Module', 'Real Archive'], 1, 'S'],
      ['HTML stands for?', ['Hyper Text Markup Language', 'High Tech Modern', 'Home Tool', 'Hyper Link'], 0, 'S'],
      ['Digits used in binary?', ['0 and 1', '1 and 2', '0 and 9', '1 and 9'], 0, 'S'],
      ['Language that styles web pages?', ['SQL', 'Python', 'CSS', 'C'], 2, 'S'],
      ['Bits in 1 byte?', ['4', '8', '16', '32'], 1, 'S'],
      ['Volatile memory example?', ['SSD', 'Hard Disk', 'RAM', 'ROM'], 2, 'S'],
      ['URL stands for?', ['Uniform Resource Locator', 'Universal Link', 'Unified List', 'User Loc'], 0, 'S'],
      ['Windows copy shortcut?', ['Ctrl+X', 'Ctrl+C', 'Ctrl+V', 'Ctrl+Z'], 1, 'S'],
      ['Device connecting networks?', ['Keyboard', 'Router', 'Printer', 'Scanner'], 1, 'S'],
      ['Data structure using FIFO?', ['Stack', 'Tree', 'Queue', 'Graph'], 2, 'C'],
      ['Binary Search avg complexity?', ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], 1, 'C'],
      ['PLC stands for?', ['Power Line', 'Programmable Logic Controller', 'Process Load', 'Primary Logic'], 1, 'C'],
      ['Domain name to IP protocol?', ['FTP', 'SMTP', 'DNS', 'SSH'], 2, 'C'],
      ['SQL stands for?', ['Simple Query', 'Structured Query Language', 'System Queue', 'Seq Query'], 1, 'C'],
      ['Removes transitive dependencies?', ['1NF', '2NF', '3NF', 'BCNF'], 2, 'C'],
      ['HTTP "Not Found" status?', ['200', '301', '404', '500'], 2, 'C'],
      ['Shortest burst first scheduling?', ['Round Robin', 'SJF', 'FCFS', 'LIFO'], 1, 'C'],
      ['TCP/IP layer for ports?', ['Physical', 'Network', 'Transport', 'Application'], 2, 'C'],
      ['React is primarily used for?', ['Databases', 'OS kernels', 'Building UIs', 'Video edit'], 2, 'C'],
    ],
  },
};

const SPORTS_META: SubjectMeta = {
  title: 'Sports',
  desc: '30 non-stop questions across cricket, football, Olympics & records.',
  icon: <Award className="h-5 w-5 text-emerald-400" />,
  accent: 'text-emerald-400',
  badgeDark: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
  badgeLight: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  cardDark: 'from-emerald-950/75 via-slate-900 to-slate-950 border-emerald-400/25',
  cardLight: 'from-emerald-50 via-white to-teal-50 border-emerald-200',
  glow: 'radial-gradient(circle at 75% 25%, rgba(16,185,129,0.35), transparent 60%)',
  questions: [
    ['Players per team in football?', ['9', '10', '11', '12'], 2, 'S'],
    ['Rings in the Olympic symbol?', ['4', '5', '6', '7'], 1, 'S'],
    ['ICC Men’s CWC 2023 winner?', ['India', 'Australia', 'England', 'NZ'], 1, 'S'],
    ['"God of Cricket"?', ['Virat Kohli', 'Ponting', 'Sachin Tendulkar', 'Lara'], 2, 'S'],
    ['2024 Summer Olympics host?', ['Tokyo', 'Paris', 'London', 'LA'], 1, 'S'],
    ['Standard football match length?', ['60 min', '80 min', '90 min', '100 min'], 2, 'S'],
    ['Sport using "LBW"?', ['Badminton', 'Tennis', 'Cricket', 'Hockey'], 2, 'S'],
    ['Men’s 100m world record holder?', ['Carl Lewis', 'Usain Bolt', 'Blake', 'Gatlin'], 1, 'S'],
    ['FIFA World Cup 2022 winner?', ['France', 'Brazil', 'Argentina', 'Croatia'], 2, 'S'],
    ['ICC T20 World Cup 2024 winner?', ['India', 'South Africa', 'Australia', 'England'], 0, 'S'],
    ['Players on court in basketball?', ['4', '5', '6', '7'], 1, 'S'],
    ['Full marathon distance?', ['21.1 km', '40.0 km', '42.195 km', '45.5 km'], 2, 'C'],
    ['Dhyan Chand’s sport?', ['Field Hockey', 'Football', 'Cricket', 'Wrestling'], 0, 'S'],
    ['Grass-court Grand Slam?', ['French Open', 'Wimbledon', 'US Open', 'Aus Open'], 1, 'C'],
    ['India’s first individual Olympic gold?', ['Neeraj', 'Sindhu', 'Abhinav Bindra', 'Sushil'], 2, 'C'],
    ['Squares on a chessboard?', ['36', '48', '56', '64'], 3, 'S'],
    ['Object hit in badminton?', ['Puck', 'Shuttlecock', 'Cue', 'Discus'], 1, 'S'],
    ['Tokyo 2020 javelin gold for India?', ['Milkha', 'Bajrang', 'Neeraj Chopra', 'Ravi'], 2, 'S'],
    ['Overs per side in ODI cricket?', ['20', '50', '60', '90'], 1, 'S'],
    ['Sport using "Love" & "Deuce"?', ['Tennis', 'Golf', 'Cricket', 'Boxing'], 0, 'S'],
    ['Most FIFA World Cup titles?', ['Germany', 'Italy', 'Brazil', 'Argentina'], 2, 'C'],
    ['Max break in snooker?', ['100', '127', '147', '155'], 2, 'C'],
    ['First Cricket World Cup winner (1975)?', ['Australia', 'West Indies', 'England', 'India'], 1, 'C'],
    ['Players per team in volleyball?', ['5', '6', '7', '8'], 1, 'S'],
    ['England vs Australia Test trophy?', ['BGT', 'The Ashes', 'Davis Cup', 'Ryder Cup'], 1, 'C'],
    ['Where "Hat-trick" was coined?', ['Football', 'Cricket', 'Hockey', 'Tennis'], 1, 'C'],
    ['F1 flag ending the race?', ['Red', 'Yellow', 'Chequered', 'Blue'], 2, 'S'],
    ['Origin country of table tennis?', ['China', 'England', 'Japan', 'Germany'], 1, 'C'],
    ['Cricket pitch length?', ['18 yd', '20 yd', '22 yd', '24 yd'], 2, 'S'],
    ['Eden Gardens is in?', ['Mumbai', 'Kolkata', 'Chennai', 'Delhi'], 1, 'S'],
  ],
};

const POLITICS_META: SubjectMeta = {
  title: 'Politics',
  desc: '30 strong questions on Constitution, Parliament & global politics.',
  icon: <Scale className="h-5 w-5 text-amber-400" />,
  accent: 'text-amber-400',
  badgeDark: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
  badgeLight: 'bg-amber-100 text-amber-800 border-amber-300',
  cardDark: 'from-amber-950/75 via-slate-900 to-slate-950 border-amber-400/25',
  cardLight: 'from-amber-50 via-white to-orange-50 border-amber-200',
  glow: 'radial-gradient(circle at 75% 25%, rgba(245,158,11,0.35), transparent 60%)',
  questions: [
    ['Role of a constitution?', ['Define powers & rights', 'Fix prices', 'Run firms', 'Run sports'], 0, 'S'],
    ['Two houses of Indian Parliament?', ['Sabha & Parishad', 'Lok & Rajya Sabha', 'Senate', 'Cabinet'], 1, 'S'],
    ['Constitutional head of India?', ['PM', 'CJI', 'President', 'Speaker'], 2, 'S'],
    ['Minimum voting age in India?', ['16', '18', '21', '25'], 1, 'S'],
    ['Father of Indian Constitution?', ['Gandhi', 'Nehru', 'Dr. B. R. Ambedkar', 'Patel'], 2, 'S'],
    ['UN headquarters location?', ['Geneva', 'New York', 'Paris', 'London'], 1, 'S'],
    ['Normal Lok Sabha term?', ['4 yrs', '5 yrs', '6 yrs', '3 yrs'], 1, 'S'],
    ['Branch interpreting laws?', ['Executive', 'Legislature', 'Judiciary', 'EC'], 2, 'S'],
    ['Upper House of Parliament?', ['Lok Sabha', 'Rajya Sabha', 'Vidhan Sabha', 'Gram Sabha'], 1, 'S'],
    ['Rajya Sabha member term?', ['4 yrs', '5 yrs', '6 yrs', '7 yrs'], 2, 'S'],
    ['Min age for President of India?', ['25', '30', '32', '35'], 3, 'S'],
    ['Who appoints the Indian PM?', ['President', 'CJI', 'Speaker', 'Vice President'], 0, 'S'],
    ['Fundamental Rights in India?', ['5', '6', '7', '8'], 1, 'S'],
    ['Conducts Indian elections?', ['Supreme Court', 'Parliament', 'Election Commission', 'NITI'], 2, 'S'],
    ['Chair of Rajya Sabha?', ['President', 'Vice President', 'PM', 'Home Minister'], 1, 'S'],
    ['Elected head of Indian state?', ['Chief Minister', 'Governor', 'Mayor', 'DM'], 0, 'S'],
    ['Abolishes untouchability?', ['Art 14', 'Art 15', 'Art 17', 'Art 21'], 2, 'C'],
    ['Life & Personal Liberty?', ['Art 19', 'Art 21', 'Art 32', 'Art 44'], 1, 'C'],
    ['"Heart & Soul" article?', ['Art 14', 'Art 19', 'Art 32', 'Art 370'], 2, 'C'],
    ['Schedules in Constitution?', ['8', '10', '12', '14'], 2, 'C'],
    ['"Mini-Constitution" amendment?', ['42nd', '44th', '73rd', '86th'], 0, 'C'],
    ['ICJ headquarters?', ['Geneva', 'New York', 'The Hague', 'Vienna'], 2, 'C'],
    ['Permanent UNSC members?', ['3', '5', '7', '10'], 1, 'C'],
    ['Panchayati Raj amendment?', ['42nd', '61st', '73rd', '91st'], 2, 'C'],
    ['Voting age 21 → 18 amendment?', ['44th', '52nd', '61st', '74th'], 2, 'C'],
    ['Certifies a Money Bill?', ['President', 'PM', 'Speaker of Lok Sabha', 'FM'], 2, 'C'],
    ['Kesavananda Bharati (1973)?', ['Restraint', 'Basic Structure', 'Lapse', 'Dual Citizen'], 1, 'C'],
    ['Max Lok Sabha seats (post-104th)?', ['543', '550', '552', '560'], 1, 'C'],
    ['Centre–State tax sharing body?', ['Finance Commission', 'RBI', 'CAG', 'SEBI'], 0, 'C'],
    ['Author of "The Republic"?', ['Aristotle', 'Plato', 'Machiavelli', 'Hobbes'], 1, 'C'],
  ],
};

function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<ProgressState>;
      return {
        candy: Math.min(TOTAL_LEVELS, Math.max(1, p.candy ?? 1)),
        bubble: Math.min(TOTAL_LEVELS, Math.max(1, p.bubble ?? 1)),
        car: Math.min(TOTAL_LEVELS, Math.max(1, p.car ?? 1)),
        bestQuiz: p.bestQuiz ?? {},
      };
    }
  } catch {
    /* ignore */
  }
  return { candy: 1, bubble: 1, car: 1, bestQuiz: {} };
}

function saveProgress(p: ProgressState) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

function useSoundEngine(muted: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const ensureCtx = useCallback(() => {
    if (!ctxRef.current) {
      const win = window as unknown as { webkitAudioContext?: typeof AudioContext };
      const Ctx = window.AudioContext || win.webkitAudioContext;
      if (!Ctx) return null;
      ctxRef.current = new Ctx();
    }
    if (ctxRef.current.state === 'suspended') void ctxRef.current.resume();
    return ctxRef.current;
  }, []);

  const tone = useCallback(
    (freq: number, dur = 0.16, vol = 0.06, type: OscillatorType = 'sine') => {
      if (muted) return;
      try {
        const ctx = ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      } catch {
        /* ignore */
      }
    },
    [muted, ensureCtx],
  );

  return {
    click: useCallback(() => tone(580, 0.055, 0.04, 'sine'), [tone]),
    correct: useCallback(() => {
      tone(523.25, 0.14, 0.07, 'triangle');
      window.setTimeout(() => tone(659.25, 0.2, 0.07, 'triangle'), 85);
    }, [tone]),
    wrong: useCallback(() => {
      tone(240, 0.16, 0.06, 'sawtooth');
      window.setTimeout(() => tone(185, 0.24, 0.05, 'triangle'), 100);
    }, [tone]),
    pop: useCallback(() => tone(680 + Math.random() * 140, 0.08, 0.05, 'triangle'), [tone]),
    win: useCallback(() => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.22, 0.07, 'triangle'), i * 95);
      });
    }, [tone]),
  };
}

type SoundApi = ReturnType<typeof useSoundEngine>;

function SceneScience() {
  const ref = useRef<Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 0.45;
  });
  return (
    <Float speed={2} rotationIntensity={0.25} floatIntensity={0.7}>
      <group ref={ref} scale={1.15}>
        <Sphere args={[0.7, 32, 32]}>
          <meshStandardMaterial color="#06b6d4" emissive="#0891b2" emissiveIntensity={0.4} metalness={0.5} />
        </Sphere>
        <Torus args={[2.2, 0.05, 16, 80]} rotation={[0.5, 0.2, 0]}>
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.45} />
        </Torus>
        <Torus args={[2.2, 0.05, 16, 80]} rotation={[-0.6, 0.4, 0.7]}>
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.45} />
        </Torus>
      </group>
    </Float>
  );
}

function SceneMaths() {
  const ref = useRef<Group>(null);
  useFrame((_, d) => {
    if (ref.current) {
      ref.current.rotation.x += d * 0.22;
      ref.current.rotation.y += d * 0.35;
    }
  });
  return (
    <Float speed={1.7} rotationIntensity={0.2} floatIntensity={0.6}>
      <group ref={ref} scale={1.15}>
        <mesh>
          <icosahedronGeometry args={[1.65, 0]} />
          <meshStandardMaterial color="#8b5cf6" wireframe />
        </mesh>
        <Torus args={[2.5, 0.06, 16, 80]} rotation={[Math.PI / 3, 0.2, 0]}>
          <meshStandardMaterial color="#a78bfa" emissive="#7c3aed" emissiveIntensity={0.4} />
        </Torus>
      </group>
    </Float>
  );
}

function SceneHistory() {
  const ref = useRef<Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 0.32;
  });
  return (
    <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.7}>
      <group ref={ref} scale={1.1}>
        <Cylinder args={[1.2, 1.2, 0.22, 24]} position={[0, -1.45, 0]}>
          <meshStandardMaterial color="#a21caf" metalness={0.6} roughness={0.25} />
        </Cylinder>
        <Cylinder args={[0.1, 1.0, 1.3, 24]} position={[0, -0.68, 0]}>
          <meshStandardMaterial color="#d946ef" metalness={0.4} roughness={0.25} />
        </Cylinder>
        <Cylinder args={[1.0, 0.1, 1.3, 24]} position={[0, 0.68, 0]}>
          <meshStandardMaterial color="#e879f9" metalness={0.4} roughness={0.25} />
        </Cylinder>
        <Cylinder args={[1.2, 1.2, 0.22, 24]} position={[0, 1.45, 0]}>
          <meshStandardMaterial color="#a21caf" metalness={0.6} roughness={0.25} />
        </Cylinder>
      </group>
    </Float>
  );
}

function SceneGeography() {
  const ref = useRef<Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 0.38;
  });
  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.6}>
      <group ref={ref} scale={1.12}>
        <Sphere args={[1.7, 48, 48]}>
          <meshStandardMaterial color="#0284c7" roughness={0.35} metalness={0.25} />
        </Sphere>
        <Sphere args={[1.77, 18, 18]}>
          <meshStandardMaterial color="#7dd3fc" wireframe transparent opacity={0.45} />
        </Sphere>
        <Torus args={[2.35, 0.05, 16, 80]} rotation={[Math.PI / 2, 0.25, 0]}>
          <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.5} />
        </Torus>
      </group>
    </Float>
  );
}

function SceneCS() {
  const ref = useRef<Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 0.35;
  });
  return (
    <Float speed={1.8} rotationIntensity={0.25} floatIntensity={0.7}>
      <group ref={ref} scale={1.15}>
        <Box args={[3.2, 0.5, 2.2]} position={[0, -0.7, 0]}>
          <meshStandardMaterial color="#4f46e5" roughness={0.3} metalness={0.35} />
        </Box>
        <Box args={[2.6, 0.45, 1.8]} position={[0, -0.15, 0]} rotation={[0, 0.3, 0]}>
          <meshStandardMaterial color="#0ea5e9" roughness={0.3} metalness={0.35} />
        </Box>
        <Box args={[2.0, 0.14, 2.0]} position={[0, 0.55, 0]} rotation={[0, Math.PI / 4, 0]}>
          <meshStandardMaterial color="#312e81" roughness={0.25} metalness={0.65} />
        </Box>
      </group>
    </Float>
  );
}

function SceneSports() {
  const ref = useRef<Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 0.55;
  });
  return (
    <Float speed={2.2} rotationIntensity={0.2} floatIntensity={0.8}>
      <group ref={ref} scale={1.12} position={[0, -0.25, 0]}>
        <Cylinder args={[1.05, 1.25, 0.42, 24]} position={[0, -1.2, 0]}>
          <meshStandardMaterial color="#065f46" metalness={0.5} />
        </Cylinder>
        <Cylinder args={[1.1, 0.45, 1.3, 32]} position={[0, 0.35, 0]}>
          <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.2} />
        </Cylinder>
        <Torus args={[2.75, 0.06, 16, 80]} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={0.5} />
        </Torus>
      </group>
    </Float>
  );
}

function ScenePolitics() {
  const ref = useRef<Group>(null);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 0.28;
  });
  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.6}>
      <group ref={ref} scale={1.1} position={[0, -0.35, 0]}>
        <Box args={[4.2, 0.32, 2.6]} position={[0, -1.15, 0]}>
          <meshStandardMaterial color="#92400e" roughness={0.4} />
        </Box>
        {[-1.5, -0.75, 0, 0.75, 1.5].map((x, idx) => (
          <Cylinder key={idx} args={[0.17, 0.19, 1.65, 16]} position={[x, -0.15, 0.75]}>
            <meshStandardMaterial color="#fde68a" roughness={0.4} />
          </Cylinder>
        ))}
        <Box args={[4.0, 0.28, 2.3]} position={[0, 0.82, 0]}>
          <meshStandardMaterial color="#f59e0b" metalness={0.45} />
        </Box>
        <Sphere args={[1.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} position={[0, 0.94, 0]}>
          <meshStandardMaterial color="#d97706" metalness={0.65} />
        </Sphere>
      </group>
    </Float>
  );
}

interface GameProps {
  level: number;
  dark: boolean;
  sound: SoundApi;
  onWin: () => void;
  onNext: () => void;
  onRetry: () => void;
  onBack: () => void;
}

const CANDY_SIZE = 8;
const CANDY_STYLES = [
  { bg: 'from-rose-400 to-rose-600 border-rose-300', glyph: '🍓' },
  { bg: 'from-amber-300 to-orange-500 border-amber-200', glyph: '🍊' },
  { bg: 'from-yellow-300 to-amber-500 border-yellow-200', glyph: '🍋' },
  { bg: 'from-emerald-400 to-green-600 border-emerald-300', glyph: '🍏' },
  { bg: 'from-purple-400 to-violet-600 border-purple-300', glyph: '🍇' },
  { bg: 'from-sky-400 to-blue-600 border-sky-300', glyph: '💎' },
];
type CandyGrid = (number | null)[][];

const candyConfig = (lvl: number) => ({
  colors: lvl <= 10 ? 4 : lvl <= 25 ? 5 : 6,
  target: 220 + (lvl - 1) * 75,
  moves: 20 + Math.floor(lvl / 5),
});

function findCandyMatches(grid: CandyGrid) {
  const matched = new Set<string>();
  const clearRows = new Set<number>();
  const clearCols = new Set<number>();
  const clearColors = new Set<number>();
  for (let r = 0; r < CANDY_SIZE; r++) {
    let run = 1;
    for (let c = 1; c <= CANDY_SIZE; c++) {
      const prev = grid[r][c - 1];
      const curr = c < CANDY_SIZE ? grid[r][c] : null;
      if (curr !== null && curr === prev) run++;
      else {
        if (prev !== null && run >= 3) {
          for (let k = c - run; k < c; k++) matched.add(`${r},${k}`);
          if (run === 4) clearRows.add(r);
          if (run >= 5) clearColors.add(prev);
        }
        run = 1;
      }
    }
  }
  for (let c = 0; c < CANDY_SIZE; c++) {
    let run = 1;
    for (let r = 1; r <= CANDY_SIZE; r++) {
      const prev = grid[r - 1][c];
      const curr = r < CANDY_SIZE ? grid[r][c] : null;
      if (curr !== null && curr === prev) run++;
      else {
        if (prev !== null && run >= 3) {
          for (let k = r - run; k < r; k++) matched.add(`${k},${c}`);
          if (run === 4) clearCols.add(c);
          if (run >= 5) clearColors.add(prev);
        }
        run = 1;
      }
    }
  }
  clearRows.forEach((r) => {
    for (let c = 0; c < CANDY_SIZE; c++) matched.add(`${r},${c}`);
  });
  clearCols.forEach((c) => {
    for (let r = 0; r < CANDY_SIZE; r++) matched.add(`${r},${c}`);
  });
  if (clearColors.size > 0) {
    for (let r = 0; r < CANDY_SIZE; r++) {
      for (let c = 0; c < CANDY_SIZE; c++) {
        const val = grid[r][c];
        if (val !== null && clearColors.has(val)) matched.add(`${r},${c}`);
      }
    }
  }
  return matched;
}

function hasValidCandyMove(grid: CandyGrid): boolean {
  for (let r = 0; r < CANDY_SIZE; r++) {
    for (let c = 0; c < CANDY_SIZE; c++) {
      const pairs = [[r, c + 1], [r + 1, c]] as const;
      for (const [nr, nc] of pairs) {
        if (nr < CANDY_SIZE && nc < CANDY_SIZE) {
          const copy = grid.map((row) => [...row]);
          const tmp = copy[r][c];
          copy[r][c] = copy[nr][nc];
          copy[nr][nc] = tmp;
          if (findCandyMatches(copy).size > 0) return true;
        }
      }
    }
  }
  return false;
}

function makeCandyBoard(colors: number): CandyGrid {
  for (let a = 0; a < 20; a++) {
    const g: CandyGrid = Array.from({ length: CANDY_SIZE }, () =>
      Array<number | null>(CANDY_SIZE).fill(null),
    );
    for (let r = 0; r < CANDY_SIZE; r++) {
      for (let c = 0; c < CANDY_SIZE; c++) {
        let pick = 0;
        for (let t = 0; t < 15; t++) {
          pick = Math.floor(Math.random() * colors);
          const sameH = c >= 2 && g[r][c - 1] === pick && g[r][c - 2] === pick;
          const sameV = r >= 2 && g[r - 1][c] === pick && g[r - 2][c] === pick;
          if (!sameH && !sameV) break;
        }
        g[r][c] = pick;
      }
    }
    if (hasValidCandyMove(g)) return g;
  }
  return Array.from({ length: CANDY_SIZE }, () =>
    Array.from({ length: CANDY_SIZE }, () => Math.floor(Math.random() * colors)),
  );
}

function gravityRefill(grid: CandyGrid, colors: number): CandyGrid {
  const next: CandyGrid = Array.from({ length: CANDY_SIZE }, () =>
    Array<number | null>(CANDY_SIZE).fill(null),
  );
  for (let c = 0; c < CANDY_SIZE; c++) {
    let w = CANDY_SIZE - 1;
    for (let r = CANDY_SIZE - 1; r >= 0; r--) {
      if (grid[r][c] !== null) {
        next[w][c] = grid[r][c];
        w--;
      }
    }
    while (w >= 0) {
      next[w][c] = Math.floor(Math.random() * colors);
      w--;
    }
  }
  return next;
}

function CandyGame({ level, dark, sound, onWin, onNext, onRetry, onBack }: GameProps) {
  const cfg = candyConfig(level);
  const [board, setBoard] = useState<CandyGrid>(() => makeCandyBoard(cfg.colors));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(cfg.moves);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [busy, setBusy] = useState(false);
  const [flashKeys, setFlashKeys] = useState<Set<string>>(new Set());
  const mountedRef = useRef(true);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    mountedRef.current = true;
    const timers = timersRef.current;
    return () => {
      mountedRef.current = false;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    timersRef.current.push(
      window.setTimeout(() => {
        if (mountedRef.current) fn();
      }, ms),
    );
  };

  const resolveChain = (startBoard: CandyGrid, startScore: number, nextMoves: number, combo = 1) => {
    const matched = findCandyMatches(startBoard);
    if (matched.size === 0) {
      setBoard(hasValidCandyMove(startBoard) ? startBoard : makeCandyBoard(cfg.colors));
      setFlashKeys(new Set());
      setBusy(false);
      if (startScore >= cfg.target) {
        setStatus('won');
        sound.win();
        onWin();
      } else if (nextMoves <= 0) {
        setStatus('lost');
        sound.wrong();
      }
      return;
    }
    setBoard(startBoard);
    setFlashKeys(matched);
    sound.pop();
    const total = startScore + matched.size * 22 * combo;
    setScore(total);
    schedule(() => {
      const cleared = startBoard.map((row, r) =>
        row.map((v, c) => (matched.has(`${r},${c}`) ? null : v)),
      );
      const refilled = gravityRefill(cleared, cfg.colors);
      setFlashKeys(new Set());
      schedule(() => resolveChain(refilled, total, nextMoves, combo + 1), 110);
    }, 170);
  };

  const handleTile = (r: number, c: number) => {
    if (busy || status !== 'playing') return;
    sound.click();
    if (!selected) {
      setSelected([r, c]);
      return;
    }
    const [sr, sc] = selected;
    if (sr === r && sc === c) {
      setSelected(null);
      return;
    }
    if (Math.abs(sr - r) + Math.abs(sc - c) !== 1) {
      setSelected([r, c]);
      return;
    }
    const swapped = board.map((row) => [...row]);
    const tmp = swapped[sr][sc];
    swapped[sr][sc] = swapped[r][c];
    swapped[r][c] = tmp;
    setSelected(null);
    if (findCandyMatches(swapped).size === 0) {
      sound.wrong();
      return;
    }
    const nextMoves = movesLeft - 1;
    setMovesLeft(nextMoves);
    setBusy(true);
    resolveChain(swapped, score, nextMoves, 1);
  };

  const pct = Math.min(100, Math.round((score / cfg.target) * 100));

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={onBack}
          className={`flex items-center gap-1.5 text-sm font-medium cursor-pointer ${
            dark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <ArrowLeft className="h-4 w-4" /> Levels
        </button>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold ${
              dark
                ? 'border-rose-400/30 bg-rose-500/20 text-rose-200'
                : 'border-rose-300 bg-rose-100 text-rose-800'
            }`}
          >
            Candy Match · Lvl {level}/{TOTAL_LEVELS}
          </span>
          <button
            onClick={() => {
              if (!busy && status === 'playing') {
                sound.click();
                setBoard(makeCandyBoard(cfg.colors));
                setSelected(null);
              }
            }}
            className={`rounded-lg border p-1.5 cursor-pointer ${
              dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'
            }`}
          >
            <Shuffle className="h-4 w-4" />
          </button>
          <button
            onClick={onRetry}
            className={`rounded-lg border p-1.5 cursor-pointer ${
              dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        className={`mb-4 grid grid-cols-3 gap-2 rounded-2xl border p-3 text-center ${
          dark ? 'border-white/10 bg-slate-900/70' : 'border-slate-200 bg-white shadow-sm'
        }`}
      >
        <div>
          <span className="block text-[11px] uppercase opacity-60">Score</span>
          <strong className="text-lg">{score}</strong>
        </div>
        <div>
          <span className="block text-[11px] uppercase opacity-60">Target</span>
          <strong className="text-lg text-rose-500">{cfg.target}</strong>
        </div>
        <div>
          <span className="block text-[11px] uppercase opacity-60">Moves</span>
          <strong className={`text-lg ${movesLeft <= 5 ? 'text-rose-500' : 'text-emerald-500'}`}>
            {movesLeft}
          </strong>
        </div>
        <div className="col-span-3 mt-1 h-2 overflow-hidden rounded-full bg-slate-500/20">
          <div
            className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <div
        className={`relative rounded-3xl border p-2.5 sm:p-3 shadow-xl ${
          dark ? 'border-white/15 bg-slate-950/90' : 'border-slate-200 bg-white'
        }`}
      >
        <div className="grid grid-cols-8 gap-1 sm:gap-1.5">
          {board.map((row, r) =>
            row.map((val, c) => {
              const st = val !== null ? CANDY_STYLES[val] : null;
              const sel = selected?.[0] === r && selected?.[1] === c;
              const flash = flashKeys.has(`${r},${c}`);
              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => handleTile(r, c)}
                  disabled={busy || status !== 'playing'}
                  className={`aspect-square rounded-lg sm:rounded-xl border bg-gradient-to-br flex items-center justify-center text-lg sm:text-2xl transition cursor-pointer ${
                    st ? st.bg : 'bg-transparent border-transparent'
                  } ${sel ? 'scale-110 ring-2 ring-white z-10' : ''} ${
                    flash ? 'scale-75 opacity-40' : ''
                  }`}
                >
                  {st?.glyph ?? ''}
                </button>
              );
            }),
          )}
        </div>
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl bg-slate-950/80 p-6 text-center backdrop-blur-sm">
            {status === 'won' ? (
              <Trophy className="mb-3 h-12 w-12 text-amber-400" />
            ) : (
              <XCircle className="mb-3 h-12 w-12 text-rose-400" />
            )}
            <h3 className="text-2xl font-bold text-white mb-1">
              {status === 'won' ? `Level ${level} Cleared!` : 'Out of Moves'}
            </h3>
            <p className="text-sm text-slate-300 mb-5">
              Score {score} / {cfg.target}
            </p>
            <div className="flex gap-3">
              <button
                onClick={onRetry}
                className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Retry
              </button>
              {status === 'won' && level < TOTAL_LEVELS && (
                <button
                  onClick={onNext}
                  className="rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  Level {level + 1} →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="mt-2.5 text-center text-xs opacity-60">
        Match 3+. 4 clears a row/column, 5 clears all of that colour.
      </p>
    </div>
  );
}

const BB_W = 420;
const BB_H = 560;
const BB_R = 20;
const BB_COLS = 10;
const BB_PAD = 10;
const BB_ROW_H = BB_R * Math.sqrt(3);
const BB_MAX_ROWS = 12;
const BB_SX = BB_W / 2;
const BB_SY = BB_H - 36;
const BB_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#06b6d4'];
const bbRowCols = (r: number) => (r % 2 === 0 ? BB_COLS : BB_COLS - 1);
const bbCenter = (r: number, c: number, top: number) => ({
  x: (r % 2 === 0 ? BB_PAD + BB_R : BB_PAD + BB_R * 2) + c * BB_R * 2,
  y: top + BB_R + r * BB_ROW_H,
});
const bbNeighbors = (r: number, c: number): [number, number][] => {
  const raw: [number, number][] =
    r % 2 === 0
      ? [[r, c - 1], [r, c + 1], [r - 1, c - 1], [r - 1, c], [r + 1, c - 1], [r + 1, c]]
      : [[r, c - 1], [r, c + 1], [r - 1, c], [r - 1, c + 1], [r + 1, c], [r + 1, c + 1]];
  return raw.filter(([nr, nc]) => nr >= 0 && nr < BB_MAX_ROWS + 2 && nc >= 0 && nc < bbRowCols(nr));
};
const bubbleConfig = (lvl: number) => ({
  rows: Math.min(7, 3 + Math.floor((lvl - 1) / 10)),
  colors: lvl <= 10 ? 4 : lvl <= 28 ? 5 : 6,
  shots: 24 + Math.floor(lvl * 0.7),
  dropEvery: Math.max(5, 11 - Math.floor(lvl / 9)),
});

function BubbleShooterGame({ level, dark, sound, onWin, onNext, onRetry, onBack }: GameProps) {
  const cfg = bubbleConfig(level);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onWinRef = useRef(onWin);
  const soundRef = useRef(sound);
  useEffect(() => {
    onWinRef.current = onWin;
    soundRef.current = sound;
  }, [onWin, sound]);

  const [score, setScore] = useState(0);
  const [shotsLeft, setShotsLeft] = useState(cfg.shots);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [curColor, setCurColor] = useState(0);
  const [nextColor, setNextColor] = useState(1);
  const stRef = useRef({
    grid: [] as (number | null)[][],
    topOffset: 10,
    shotsUsed: 0,
    shotsLeft: cfg.shots,
    score: 0,
    curColor: 0,
    nextColor: 1,
    aimAngle: -Math.PI / 2,
    proj: null as null | { x: number; y: number; vx: number; vy: number; color: number },
    over: false,
    dark,
  });
  useEffect(() => {
    stRef.current.dark = dark;
  }, [dark]);

  useEffect(() => {
    const pickCol = (g: (number | null)[][]) => {
      const present = new Set<number>();
      g.forEach((row) => row.forEach((v) => { if (v !== null) present.add(v); }));
      const pool = present.size > 0
        ? Array.from(present)
        : Array.from({ length: cfg.colors }, (_, i) => i);
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const grid = Array.from({ length: BB_MAX_ROWS + 2 }, (_, r) =>
      Array<number | null>(bbRowCols(r)).fill(null),
    );
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < bbRowCols(r); c++) {
        grid[r][c] = Math.floor(Math.random() * cfg.colors);
      }
    }
    const c1 = pickCol(grid);
    const c2 = pickCol(grid);
    stRef.current = {
      grid,
      topOffset: 10,
      shotsUsed: 0,
      shotsLeft: cfg.shots,
      score: 0,
      curColor: c1,
      nextColor: c2,
      aimAngle: -Math.PI / 2,
      proj: null,
      over: false,
      dark: stRef.current.dark,
    };
    setCurColor(c1);
    setNextColor(c2);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const drawB = (x: number, y: number, idx: number) => {
      const g = ctx.createRadialGradient(x - 6, y - 6, 3, x, y, BB_R);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.28, BB_COLORS[idx % BB_COLORS.length]);
      g.addColorStop(1, '#0f172a');
      ctx.beginPath();
      ctx.arc(x, y, BB_R - 1, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    };

    const snap = (px: number, py: number, color: number) => {
      const s = stRef.current;
      let br = 0;
      let bc = 0;
      let bd = Infinity;
      let found = false;
      for (let r = 0; r < BB_MAX_ROWS + 1; r++) {
        for (let c = 0; c < bbRowCols(r); c++) {
          if (s.grid[r][c] !== null) continue;
          const pt = bbCenter(r, c, s.topOffset);
          const d = (pt.x - px) ** 2 + (pt.y - py) ** 2;
          if (d < bd) {
            bd = d;
            br = r;
            bc = c;
            found = true;
          }
        }
      }
      if (!found) {
        s.over = true;
        setStatus('lost');
        soundRef.current.wrong();
        return;
      }
      s.grid[br][bc] = color;
      const seen = new Set<string>([`${br},${bc}`]);
      const q: [number, number][] = [[br, bc]];
      const cl: [number, number][] = [[br, bc]];
      while (q.length > 0) {
        const cur = q.pop();
        if (!cur) continue;
        for (const [nr, nc] of bbNeighbors(cur[0], cur[1])) {
          const k = `${nr},${nc}`;
          if (!seen.has(k) && s.grid[nr][nc] === color) {
            seen.add(k);
            q.push([nr, nc]);
            cl.push([nr, nc]);
          }
        }
      }
      if (cl.length >= 3) {
        cl.forEach(([pr, pc]) => { s.grid[pr][pc] = null; });
        s.score += cl.length * 20;
        soundRef.current.pop();
        const conn = new Set<string>();
        const fq: [number, number][] = [];
        for (let c = 0; c < bbRowCols(0); c++) {
          if (s.grid[0][c] !== null) {
            conn.add(`0,${c}`);
            fq.push([0, c]);
          }
        }
        while (fq.length > 0) {
          const cur = fq.pop();
          if (!cur) continue;
          for (const [nr, nc] of bbNeighbors(cur[0], cur[1])) {
            const k = `${nr},${nc}`;
            if (!conn.has(k) && s.grid[nr][nc] !== null) {
              conn.add(k);
              fq.push([nr, nc]);
            }
          }
        }
        let drop = 0;
        for (let r = 0; r < s.grid.length; r++) {
          for (let c = 0; c < bbRowCols(r); c++) {
            if (s.grid[r][c] !== null && !conn.has(`${r},${c}`)) {
              s.grid[r][c] = null;
              drop++;
            }
          }
        }
        s.score += drop * 30;
      }
      s.shotsUsed++;
      s.shotsLeft--;
      let rem = 0;
      s.grid.forEach((row) => row.forEach((v) => { if (v !== null) rem++; }));
      if (rem === 0) {
        s.over = true;
        setScore(s.score);
        setShotsLeft(s.shotsLeft);
        setStatus('won');
        soundRef.current.win();
        onWinRef.current();
        return;
      }
      if (s.shotsUsed % cfg.dropEvery === 0) s.topOffset += BB_ROW_H * 0.65;
      let crossed = false;
      for (let r = 0; r < s.grid.length; r++) {
        for (let c = 0; c < bbRowCols(r); c++) {
          if (s.grid[r][c] !== null && bbCenter(r, c, s.topOffset).y + BB_R >= BB_SY - 38) {
            crossed = true;
          }
        }
      }
      if (crossed || s.shotsLeft <= 0) {
        s.over = true;
        setScore(s.score);
        setShotsLeft(s.shotsLeft);
        setStatus('lost');
        soundRef.current.wrong();
        return;
      }
      const nxt = pickCol(s.grid);
      s.curColor = s.grid.some((row) => row.includes(s.nextColor)) ? s.nextColor : nxt;
      s.nextColor = nxt;
      setCurColor(s.curColor);
      setNextColor(s.nextColor);
      setScore(s.score);
      setShotsLeft(s.shotsLeft);
    };

    let raf = 0;
    const tick = () => {
      const s = stRef.current;
      ctx.fillStyle = s.dark ? '#090d1a' : '#eef4fb';
      ctx.fillRect(0, 0, BB_W, BB_H);
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(244,63,94,0.6)';
      ctx.beginPath();
      ctx.moveTo(0, BB_SY - 38);
      ctx.lineTo(BB_W, BB_SY - 38);
      ctx.stroke();
      ctx.restore();
      if (!s.proj && !s.over) {
        ctx.save();
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = s.dark ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.35)';
        ctx.lineWidth = 2;
        let ax = BB_SX;
        let ay = BB_SY;
        let vx = Math.cos(s.aimAngle) * 12;
        const vy = Math.sin(s.aimAngle) * 12;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        for (let i = 0; i < 36; i++) {
          ax += vx;
          ay += vy;
          if (ax < BB_PAD + BB_R || ax > BB_W - BB_PAD - BB_R) {
            vx *= -1;
            ax = Math.max(BB_PAD + BB_R, Math.min(BB_W - BB_PAD - BB_R, ax));
          }
          ctx.lineTo(ax, ay);
          if (ay < s.topOffset + BB_R) break;
        }
        ctx.stroke();
        ctx.restore();
      }
      if (s.proj) {
        for (let sub = 0; sub < 2; sub++) {
          s.proj.x += s.proj.vx * 0.5;
          s.proj.y += s.proj.vy * 0.5;
          if (s.proj.x < BB_PAD + BB_R || s.proj.x > BB_W - BB_PAD - BB_R) {
            s.proj.vx *= -1;
            s.proj.x = Math.max(BB_PAD + BB_R, Math.min(BB_W - BB_PAD - BB_R, s.proj.x));
          }
          let hit = s.proj.y <= s.topOffset + BB_R;
          if (!hit) {
            for (let r = 0; r < s.grid.length && !hit; r++) {
              for (let c = 0; c < bbRowCols(r); c++) {
                if (s.grid[r][c] === null) continue;
                const pt = bbCenter(r, c, s.topOffset);
                const d2 = (pt.x - s.proj.x) ** 2 + (pt.y - s.proj.y) ** 2;
                if (d2 <= (BB_R * 1.85) ** 2) {
                  hit = true;
                  break;
                }
              }
            }
          }
          if (hit) {
            const p = s.proj;
            s.proj = null;
            snap(p.x, p.y, p.color);
            break;
          }
        }
      }
      for (let r = 0; r < s.grid.length; r++) {
        for (let c = 0; c < bbRowCols(r); c++) {
          const v = s.grid[r][c];
          if (v !== null) {
            const pt = bbCenter(r, c, s.topOffset);
            drawB(pt.x, pt.y, v);
          }
        }
      }
      if (s.proj) drawB(s.proj.x, s.proj.y, s.proj.color);
      else if (!s.over) drawB(BB_SX, BB_SY, s.curColor);
      ctx.beginPath();
      ctx.arc(BB_SX, BB_SY, 24, 0, Math.PI * 2);
      ctx.strokeStyle = s.dark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cfg.colors, cfg.dropEvery, cfg.rows, cfg.shots, level]);

  const aim = (cx: number, cy: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ny = ((cy - rect.top) / rect.height) * BB_H - BB_SY;
    const nx = ((cx - rect.left) / rect.width) * BB_W - BB_SX;
    stRef.current.aimAngle = Math.max(-Math.PI + 0.22, Math.min(-0.22, Math.atan2(ny, nx)));
  };
  const fire = () => {
    const s = stRef.current;
    if (s.proj || s.over) return;
    sound.click();
    s.proj = {
      x: BB_SX,
      y: BB_SY,
      vx: Math.cos(s.aimAngle) * 13,
      vy: Math.sin(s.aimAngle) * 13,
      color: s.curColor,
    };
  };
  const swap = () => {
    const s = stRef.current;
    if (s.proj || s.over) return;
    sound.click();
    const t = s.curColor;
    s.curColor = s.nextColor;
    s.nextColor = t;
    setCurColor(s.curColor);
    setNextColor(s.nextColor);
  };

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={onBack}
          className={`flex items-center gap-1.5 text-sm font-medium cursor-pointer ${
            dark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <ArrowLeft className="h-4 w-4" /> Levels
        </button>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold ${
              dark
                ? 'border-sky-400/30 bg-sky-500/20 text-sky-200'
                : 'border-sky-300 bg-sky-100 text-sky-800'
            }`}
          >
            Bubble Shooter · Lvl {level}/{TOTAL_LEVELS}
          </span>
          <button
            onClick={onRetry}
            className={`rounded-lg border p-1.5 cursor-pointer ${
              dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        className={`mb-3 flex items-center justify-between rounded-2xl border px-4 py-2.5 ${
          dark ? 'border-white/10 bg-slate-900/70' : 'border-slate-200 bg-white shadow-sm'
        }`}
      >
        <div>
          <span className="text-[11px] uppercase opacity-60 block">Score</span>
          <strong className="text-lg">{score}</strong>
        </div>
        <div>
          <span className="text-[11px] uppercase opacity-60 block">Shots</span>
          <strong className={`text-lg ${shotsLeft <= 6 ? 'text-rose-500' : 'text-emerald-500'}`}>
            {shotsLeft}
          </strong>
        </div>
        <button
          onClick={swap}
          className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
            dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-slate-50'
          }`}
        >
          <span className="h-4 w-4 rounded-full" style={{ background: BB_COLORS[curColor] }} />
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="h-4 w-4 rounded-full" style={{ background: BB_COLORS[nextColor] }} />
        </button>
      </div>
      <div
        className={`relative overflow-hidden rounded-3xl border shadow-xl ${
          dark ? 'border-white/15' : 'border-slate-300'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={BB_W}
          height={BB_H}
          onMouseMove={(e) => aim(e.clientX, e.clientY)}
          onClick={fire}
          onTouchStart={(e) => {
            if (e.touches[0]) aim(e.touches[0].clientX, e.touches[0].clientY);
          }}
          onTouchMove={(e) => {
            if (e.touches[0]) aim(e.touches[0].clientX, e.touches[0].clientY);
          }}
          onTouchEnd={fire}
          className="block w-full touch-none cursor-crosshair"
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 p-6 text-center backdrop-blur-sm">
            {status === 'won' ? (
              <Trophy className="mb-3 h-12 w-12 text-amber-400" />
            ) : (
              <XCircle className="mb-3 h-12 w-12 text-rose-400" />
            )}
            <h3 className="text-2xl font-bold text-white mb-1">
              {status === 'won' ? `Level ${level} Cleared!` : 'Game Over'}
            </h3>
            <p className="text-sm text-slate-300 mb-5">Score: {score}</p>
            <div className="flex gap-3">
              <button
                onClick={onRetry}
                className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Retry
              </button>
              {status === 'won' && level < TOTAL_LEVELS && (
                <button
                  onClick={onNext}
                  className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  Level {level + 1} →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const CR_W = 400;
const CR_H = 540;
const CR_CW = 42;
const CR_CH = 68;
const ENEMY_COLORS = ['#ef4444', '#f59e0b', '#a855f7', '#06b6d4', '#ec4899'];
const carConfig = (lvl: number) => ({
  lanes: lvl <= 20 ? 3 : 4,
  speed: 3.6 + (lvl - 1) * 0.13,
  targetDist: 380 + (lvl - 1) * 55,
  spawnGap: Math.max(24, 58 - Math.floor(lvl * 0.65)),
});

function CarGame({ level, dark, sound, onWin, onNext, onRetry, onBack }: GameProps) {
  const cfg = carConfig(level);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onWinRef = useRef(onWin);
  const soundRef = useRef(sound);
  useEffect(() => {
    onWinRef.current = onWin;
    soundRef.current = sound;
  }, [onWin, sound]);

  const [dist, setDist] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const ref = useRef({
    lane: Math.floor(cfg.lanes / 2),
    px: 0,
    py: CR_H - 96,
    enemies: [] as { lane: number; y: number; mul: number; color: string }[],
    coins: [] as { lane: number; y: number }[],
    stripe: 0,
    frame: 0,
    dist: 0,
    score: 0,
    lives: 3,
    invuln: 0,
    boost: false,
    over: false,
    dark,
  });
  useEffect(() => {
    ref.current.dark = dark;
  }, [dark]);

  const moveLane = useCallback(
    (dir: -1 | 1) => {
      const s = ref.current;
      if (s.over) return;
      const next = Math.max(0, Math.min(cfg.lanes - 1, s.lane + dir));
      if (next !== s.lane) {
        s.lane = next;
        soundRef.current.click();
      }
    },
    [cfg.lanes],
  );

  useEffect(() => {
    const rx = 36;
    const rw = CR_W - rx * 2;
    const lw = rw / cfg.lanes;
    const lxCenter = (l: number) => rx + l * lw + lw / 2;
    const startLane = Math.floor(cfg.lanes / 2);
    ref.current = {
      lane: startLane,
      px: lxCenter(startLane),
      py: CR_H - 96,
      enemies: [],
      coins: [],
      stripe: 0,
      frame: 0,
      dist: 0,
      score: 0,
      lives: 3,
      invuln: 0,
      boost: false,
      over: false,
      dark: ref.current.dark,
    };

    const kd = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || k === 'a') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowRight' || k === 'd') {
        e.preventDefault();
        moveLane(1);
      } else if (e.key === 'ArrowUp' || k === 'w') {
        e.preventDefault();
        ref.current.boost = true;
      }
    };
    const ku = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') ref.current.boost = false;
    };
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return () => {
        window.removeEventListener('keydown', kd);
        window.removeEventListener('keyup', ku);
      };
    }

    const rRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
      ctx.fill();
    };
    const drawCar = (x: number, y: number, color: string, isP: boolean, blink: boolean) => {
      if (blink) ctx.globalAlpha = 0.45;
      const lx = x - CR_CW / 2;
      const ty = y - CR_CH / 2;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(lx - 4, ty + 10, 6, 14);
      ctx.fillRect(lx + CR_CW - 2, ty + 10, 6, 14);
      ctx.fillRect(lx - 4, ty + CR_CH - 24, 6, 14);
      ctx.fillRect(lx + CR_CW - 2, ty + CR_CH - 24, 6, 14);
      ctx.fillStyle = color;
      rRect(lx, ty, CR_CW, CR_CH, 10);
      ctx.fillStyle = isP ? '#bae6fd' : '#1e293b';
      rRect(lx + 6, ty + (isP ? 14 : 38), CR_CW - 12, 16, 4);
      ctx.fillStyle = isP ? '#fef08a' : '#fca5a5';
      const ly = isP ? ty + 2 : ty + CR_CH - 5;
      ctx.fillRect(lx + 6, ly, 8, 4);
      ctx.fillRect(lx + CR_CW - 14, ly, 8, 4);
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    const tick = () => {
      const s = ref.current;
      const spd = cfg.speed * (s.boost ? 1.55 : 1);
      if (!s.over) {
        s.frame++;
        s.stripe = (s.stripe + spd) % 48;
        s.dist += spd * 0.2;
        if (s.invuln > 0) s.invuln--;
        s.px += (lxCenter(s.lane) - s.px) * 0.25;
        if (s.frame % cfg.spawnGap === 0) {
          const occ = new Set(s.enemies.filter((e) => e.y < 140).map((e) => e.lane));
          if (occ.size < cfg.lanes - 1) {
            const open = Array.from({ length: cfg.lanes }, (_, i) => i).filter((i) => !occ.has(i));
            const lane = open[Math.floor(Math.random() * open.length)];
            const color = ENEMY_COLORS[Math.floor(Math.random() * ENEMY_COLORS.length)];
            s.enemies.push({ lane, y: -CR_CH, mul: 0.72 + Math.random() * 0.35, color });
          }
        }
        if (s.frame % 75 === 0) {
          s.coins.push({ lane: Math.floor(Math.random() * cfg.lanes), y: -24 });
        }
        s.enemies = s.enemies.filter((en) => {
          en.y += spd * en.mul;
          const hitX = Math.abs(lxCenter(en.lane) - s.px) < CR_CW - 10;
          const hitY = Math.abs(en.y - s.py) < CR_CH - 12;
          if (s.invuln === 0 && hitX && hitY) {
            s.lives--;
            s.invuln = 85;
            soundRef.current.wrong();
            setLives(s.lives);
            if (s.lives <= 0) {
              s.over = true;
              setStatus('lost');
            }
            return false;
          }
          return en.y < CR_H + 80;
        });
        s.coins = s.coins.filter((cn) => {
          cn.y += spd * 0.9;
          const gotX = Math.abs(lxCenter(cn.lane) - s.px) < 28;
          const gotY = Math.abs(cn.y - s.py) < 38;
          if (gotX && gotY) {
            s.score += 50;
            soundRef.current.pop();
            setScore(s.score);
            return false;
          }
          return cn.y < CR_H + 40;
        });
        if (s.frame % 6 === 0) setDist(Math.min(cfg.targetDist, Math.round(s.dist)));
        if (!s.over && s.dist >= cfg.targetDist) {
          s.over = true;
          s.score += 100 + s.lives * 50;
          setScore(s.score);
          setDist(cfg.targetDist);
          setStatus('won');
          soundRef.current.win();
          onWinRef.current();
        }
      }
      ctx.fillStyle = s.dark ? '#0f172a' : '#86efac';
      ctx.fillRect(0, 0, CR_W, CR_H);
      ctx.fillStyle = s.dark ? '#1e293b' : '#475569';
      ctx.fillRect(rx, 0, rw, CR_H);
      ctx.fillStyle = s.dark ? '#f59e0b' : '#e2e8f0';
      ctx.fillRect(rx - 5, 0, 5, CR_H);
      ctx.fillRect(rx + rw, 0, 5, CR_H);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let l = 1; l < cfg.lanes; l++) {
        for (let y = -48 + s.stripe; y < CR_H; y += 48) {
          ctx.fillRect(rx + l * lw - 2, y, 4, 24);
        }
      }
      const remPx = (cfg.targetDist - s.dist) / 0.2;
      if (remPx < CR_H) {
        const fy = s.py - remPx;
        for (let x = rx; x < rx + rw; x += 16) {
          const even = ((x - rx) / 16) % 2 === 0;
          ctx.fillStyle = even ? '#fff' : '#0f172a';
          ctx.fillRect(x, fy, 16, 12);
          ctx.fillStyle = even ? '#0f172a' : '#fff';
          ctx.fillRect(x, fy + 12, 16, 12);
        }
      }
      s.coins.forEach((cn) => {
        ctx.beginPath();
        ctx.arc(lxCenter(cn.lane), cn.y, 11, 0, Math.PI * 2);
        ctx.fillStyle = '#facc15';
        ctx.fill();
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 2;
        ctx.stroke();
      });
      s.enemies.forEach((en) => drawCar(lxCenter(en.lane), en.y, en.color, false, false));
      const blink = s.invuln > 0 && Math.floor(s.invuln / 6) % 2 === 0;
      drawCar(s.px, s.py, '#10b981', true, blink);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, [cfg.lanes, cfg.spawnGap, cfg.speed, cfg.targetDist, level, moveLane]);

  const pct = Math.min(100, Math.round((dist / cfg.targetDist) * 100));

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={onBack}
          className={`flex items-center gap-1.5 text-sm font-medium cursor-pointer ${
            dark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <ArrowLeft className="h-4 w-4" /> Levels
        </button>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold ${
              dark
                ? 'border-amber-400/30 bg-amber-500/20 text-amber-200'
                : 'border-amber-300 bg-amber-100 text-amber-800'
            }`}
          >
            Car Racer · Lvl {level}/{TOTAL_LEVELS}
          </span>
          <button
            onClick={onRetry}
            className={`rounded-lg border p-1.5 cursor-pointer ${
              dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        className={`mb-3 rounded-2xl border px-4 py-2.5 ${
          dark ? 'border-white/10 bg-slate-900/70' : 'border-slate-200 bg-white shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((h) => (
              <Heart
                key={h}
                className={`h-4 w-4 ${h < lives ? 'fill-rose-500 text-rose-500' : 'opacity-30'}`}
              />
            ))}
          </div>
          <span className="text-xs font-bold">
            {dist}m / {cfg.targetDist}m
          </span>
          <strong className="text-sm text-amber-500">{score} pts</strong>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-500/20">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <div
        className={`relative overflow-hidden rounded-3xl border shadow-xl ${
          dark ? 'border-white/15' : 'border-slate-300'
        }`}
      >
        <canvas ref={canvasRef} width={CR_W} height={CR_H} className="block w-full" />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 p-6 text-center backdrop-blur-sm">
            {status === 'won' ? (
              <Trophy className="mb-3 h-12 w-12 text-amber-400" />
            ) : (
              <XCircle className="mb-3 h-12 w-12 text-rose-400" />
            )}
            <h3 className="text-2xl font-bold text-white mb-1">
              {status === 'won' ? `Level ${level} Finished!` : 'Crashed!'}
            </h3>
            <p className="text-sm text-slate-300 mb-5">Score: {score} pts</p>
            <div className="flex gap-3">
              <button
                onClick={onRetry}
                className="rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Retry
              </button>
              {status === 'won' && level < TOTAL_LEVELS && (
                <button
                  onClick={onNext}
                  className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  Level {level + 1} →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          onClick={() => moveLane(-1)}
          className={`flex items-center justify-center gap-1 rounded-xl border py-3 font-bold cursor-pointer ${
            dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'
          }`}
        >
          <ChevronLeft className="h-5 w-5" /> Left
        </button>
        <button
          onMouseDown={() => {
            ref.current.boost = true;
          }}
          onMouseUp={() => {
            ref.current.boost = false;
          }}
          onMouseLeave={() => {
            ref.current.boost = false;
          }}
          onTouchStart={() => {
            ref.current.boost = true;
          }}
          onTouchEnd={() => {
            ref.current.boost = false;
          }}
          className="flex items-center justify-center gap-1 rounded-xl bg-amber-500 py-3 font-bold text-white cursor-pointer"
        >
          <Zap className="h-4 w-4" /> Boost
        </button>
        <button
          onClick={() => moveLane(1)}
          className={`flex items-center justify-center gap-1 rounded-xl border py-3 font-bold cursor-pointer ${
            dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'
          }`}
        >
          Right <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export default function App() {
 const [showRunner, setShowRunner] = useState(false);
 const [showMathSolver, setShowMathSolver] = useState(false);
 const [showLudo, setShowLudo] = useState(false);
 const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const dark = theme === 'dark';
  const [mode, setMode] = useState<AppMode>('home');
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState<ProgressState>(loadProgress);
  const [quizCat, setQuizCat] = useState<TopQuizCategory | null>(null);
  const [eduSub, setEduSub] = useState<EduSubject | null>(null);
  const [quizPhase, setQuizPhase] = useState<'hub' | 'edu-subjects' | 'playing' | 'result'>('hub');
  const [qIndex, setQIndex] = useState(0);
  const [qScore, setQScore] = useState(0);
  const [qPick, setQPick] = useState<number | null>(null);
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [gameLevel, setGameLevel] = useState<number | null>(null);
  const [gameRunId, setGameRunId] = useState(0);
  const [isWalking, setIsWalking] = useState(false);
  const [steps, setSteps] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const sound = useSoundEngine(muted);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    if (!isWalking) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((p) => p + 1);
      setSteps((p) => p + 1);
      setDistanceMeters((p) => p + 0.76);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isWalking]);

  const unlockNextLevel = (g: GameId, cleared: number) => {
    setProgress((prev) => {
      const next: ProgressState = {
        ...prev,
        [g]: Math.min(TOTAL_LEVELS, Math.max(prev[g], cleared + 1)),
      };
      saveProgress(next);
      return next;
    });
  };

  const activeMeta: SubjectMeta | null =
    quizCat === 'education' && eduSub
      ? EDU_SUBJECTS[eduSub]
      : quizCat === 'sports'
        ? SPORTS_META
        : quizCat === 'politics'
          ? POLITICS_META
          : null;
  const activeKey = quizCat === 'education' && eduSub ? `edu_${eduSub}` : quizCat ?? '';
  const activeQ = activeMeta ? activeMeta.questions[qIndex] : null;
  const qProgress = activeMeta
    ? ((qIndex + (qPick !== null ? 1 : 0)) / activeMeta.questions.length) * 100
    : 0;

  const startQuiz = (cat: TopQuizCategory, sub: EduSubject | null) => {
    sound.click();
    setQuizCat(cat);
    setEduSub(sub);
    setQIndex(0);
    setQScore(0);
    setQPick(null);
    setQuizPhase('playing');
  };

  const answerQuiz = (idx: number) => {
    if (qPick !== null || !activeQ) return;
    setQPick(idx);
    if (idx === activeQ[2]) {
      setQScore((s) => s + 1);
      sound.correct();
    } else {
      sound.wrong();
    }
  };

  const nextQuizQ = () => {
    sound.click();
    if (!activeMeta) return;
    if (qIndex + 1 < activeMeta.questions.length) {
      setQIndex((i) => i + 1);
      setQPick(null);
    } else {
      setProgress((prev) => {
        const best = Math.max(prev.bestQuiz[activeKey] ?? 0, qScore);
        const next: ProgressState = {
          ...prev,
          bestQuiz: { ...prev.bestQuiz, [activeKey]: best },
        };
        saveProgress(next);
        return next;
      });
      sound.win();
      setQuizPhase('result');
    }
  };

  const goQuizRoot = () => {
    sound.click();
    setMode('quiz');
    setQuizCat(null);
    setEduSub(null);
    setQuizPhase('hub');
  };

  const goGamesRoot = () => {
    sound.click();
    setMode('games');
    setActiveGame(null);
    setGameLevel(null);
  };

  const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
  const cardBase = dark
    ? 'border-white/10 bg-slate-900/70'
    : 'border-slate-200 bg-white shadow-sm';
  const navOff = dark
    ? 'text-slate-400 hover:text-white hover:bg-white/5'
    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100';

  const gamesList: {
    id: GameId;
    title: string;
    desc: string;
    icon: ReactNode;
    acc: string;
    card: string;
  }[] = [
    {
      id: 'candy',
      title: 'Candy Match',
      desc: 'Match-3 puzzle with combos & 50 stages.',
      icon: <Gem className="h-7 w-7 text-rose-400" />,
      acc: 'text-rose-400',
      card: dark
        ? 'from-rose-950/75 via-slate-900 to-slate-950 border-rose-400/30'
        : 'from-rose-50 via-white to-pink-50 border-rose-200 shadow-sm',
    },
    {
      id: 'bubble',
      title: 'Bubble Shooter',
      desc: 'Bounce-aim shooter & 50 stages.',
      icon: <CircleDot className="h-7 w-7 text-sky-400" />,
      acc: 'text-sky-400',
      card: dark
        ? 'from-sky-950/75 via-slate-900 to-slate-950 border-sky-400/30'
        : 'from-sky-50 via-white to-cyan-50 border-sky-200 shadow-sm',
    },
    {
      id: 'car',
      title: 'Car Highway Racer',
      desc: 'Traffic dodge, coins, boost & 50 stages.',
      icon: <Car className="h-7 w-7 text-amber-400" />,
      acc: 'text-amber-400',
      card: dark
        ? 'from-amber-950/75 via-slate-900 to-slate-950 border-amber-400/30'
        : 'from-amber-50 via-white to-yellow-50 border-amber-200 shadow-sm',
    },
  ];

  const renderActiveGame = (id: GameId, lvl: number) => {
    const props: GameProps = {
      level: lvl,
      dark,
      sound,
      onWin: () => unlockNextLevel(id, lvl),
      onNext: () => {
        setGameLevel((l) => (l ? Math.min(TOTAL_LEVELS, l + 1) : 1));
        setGameRunId((r) => r + 1);
      },
      onRetry: () => setGameRunId((r) => r + 1),
      onBack: () => {
        sound.click();
        setGameLevel(null);
      },
    };
    const k = `${id}-${lvl}-${gameRunId}`;
    if (id === 'candy') return <CandyGame key={k} {...props} />;
    if (id === 'bubble') return <BubbleShooterGame key={k} {...props} />;
    if (id === 'car') return <ApexCarGame key={k} dark={dark} onBack={goGamesRoot} />;
return <CarGame key={k} {...props} />;
  };
if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="text-sm font-semibold tracking-wider text-indigo-400">
          Loading Campus Blitz...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-white">
        <AuthModal onClose={() => {}} />
      </div>
    );
  }
  if (showRunner) {
    return (
      <div className={`min-h-screen p-4 ${dark ? 'bg-[#070B14] text-white' : 'bg-[#F3F6FB] text-slate-900'}`}>
        <EndlessRunner dark={dark} onBack={() => setShowRunner(false)} />
      </div>
    );
  }
  if (showMathSolver) {
    return (
      <div className={`min-h-screen p-4 ${dark ? 'bg-transparent text-white' : 'bg-transparent text-slate-900'}`}>
        <SkyBackground dark={dark} />
        <MathSolver dark={dark} onBack={() => setShowMathSolver(false)} />
      </div>
    );
  }
  if (showLudo) {
    return (
      <div className={`min-h-screen p-4 ${dark ? 'bg-transparent text-white' : 'bg-transparent text-slate-900'}`}>
        <SkyBackground dark={dark} />
        <LudoGame dark={dark} onBack={() => setShowLudo(false)} />
      </div>
    );
  }
  return (
    
    
      <div
      className={`relative min-h-screen font-sans transition-colors duration-300 overflow-x-hidden ${
        dark ? 'bg-transparent text-white' : 'bg-transparent text-slate-900'
      }`}
    >
      <SkyBackground dark={dark} />
      {mode === 'quiz' && quizPhase === 'playing' && activeMeta && (
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
          <div
            className="absolute inset-0"
            style={{ background: activeMeta.glow, opacity: dark ? 0.9 : 0.45 }}
          />
          <Canvas
  camera={{ position: [0, 0.4, 10], fov: 55 }}
  dpr={[1, 2]}
  resize={{ scroll: false }}
  className="h-full w-full"
>
            <ambientLight intensity={dark ? 0.65 : 1} />
            <directionalLight position={[6, 8, 6]} intensity={dark ? 1.5 : 1.2} />
            <Suspense fallback={null}>
              {quizCat === 'education' && eduSub === 'science' && <SceneScience />}
              {quizCat === 'education' && eduSub === 'maths' && <SceneMaths />}
              {quizCat === 'education' && eduSub === 'history' && <SceneHistory />}
              {quizCat === 'education' && eduSub === 'geography' && <SceneGeography />}
              {quizCat === 'education' && eduSub === 'cs' && <SceneCS />}
              {quizCat === 'sports' && <SceneSports />}
              {quizCat === 'politics' && <ScenePolitics />}
            </Suspense>
            {dark && <Stars radius={85} depth={40} count={2000} factor={3} fade />}
          </Canvas>
          <div className={`absolute inset-0 ${dark ? 'bg-slate-950/35' : 'bg-white/55'}`} />
        </div>
      )}

      <header
        className={`sticky top- z-50 border-b px-4 sm:px-6 py-3 backdrop-blur-md ${
          dark ? 'border-white/10 bg-slate-950/85' : 'border-slate-200 bg-white/90 shadow-sm'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => {
              sound.click();
              setMode('home');
            }}
            className="flex items-center gap-2 font-extrabold tracking-wider text-sky-500 cursor-pointer text-base sm:text-lg"
          >
            <Sparkles className="h-5 w-5" />
            <span>CAMPUS BLITZ</span>
          </button>
          <nav className="flex flex-wrap items-center gap-1">
            
            <button
              onClick={() => {
                sound.click();
                setMode('home');
              }}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium cursor-pointer ${
                mode === 'home'
                  ? dark
                    ? 'bg-white/10 text-white'
                    : 'bg-slate-900 text-white'
                  : navOff
              }`}
            >
              <Home className="h-4 w-4" /> Home
            </button>
            <button
              onClick={goQuizRoot}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium cursor-pointer ${
                mode === 'quiz'
                  ? 'bg-indigo-500/20 text-indigo-500 border border-indigo-400/40'
                  : navOff
              }`}
            >
              <Trophy className="h-4 w-4" /> Quiz
            </button>
            <button
              onClick={goGamesRoot}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium cursor-pointer ${
                mode === 'games'
                  ? 'bg-rose-500/20 text-rose-500 border border-rose-400/40'
                  : navOff
              }`}
            >
              <Gamepad2 className="h-4 w-4" /> Games
            </button>
            <button
              onClick={() => {
                sound.click();
                setMode('fitness');
              }}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium cursor-pointer ${
                mode === 'fitness'
                  ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-400/40'
                  : navOff
              }`}
            >
              <Footprints className="h-4 w-4" /> Fitness
            </button>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sound.click();
                setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                dark
                  ? 'border-white/15 bg-white/5 text-amber-300'
                  : 'border-slate-300 bg-slate-100 text-slate-700'
              }`}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="hidden sm:inline">{dark ? 'Light' : 'Dark'}</span>
            </button>
            <button
              onClick={() => setMuted((m) => !m)}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border cursor-pointer ${
                dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-slate-100'
              }`}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-500" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-500" />
              )}
            </button>
            <button
            onClick={() => signOut(auth)}
            className="rounded-xl border border-slate-500/40 px-3 py-2 text-xs font-semibold hover:bg-slate-800/40"
          >
            Logout
          </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-8 pb-16">
        {mode === 'home' && (
          <div>
            <div
              className={`mb-8 rounded-3xl border p-7 sm:p-10 ${
                dark
                  ? 'border-white/10 bg-gradient-to-br from-indigo-950/60 via-slate-900/90 to-rose-950/35'
                  : 'border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-rose-50 shadow-sm'
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold mb-4 ${
                  dark
                    ? 'border-sky-400/30 bg-sky-500/15 text-sky-300'
                    : 'border-sky-300 bg-sky-100 text-sky-800'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> 160 Questions · 150 Levels · Dark &amp; Light
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-3">
                Learn, Play &amp; Track
              </h1>
              <p className={`max-w-2xl text-sm sm:text-base mb-6 ${mutedText}`}>
                Education (5 subjects, School to College), Sports (30), Politics (30), 3 Arcade Games
                (50 levels each), and Walking Fitness.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={goQuizRoot}
                  className="rounded-xl bg-indigo-500 px-5 py-3 text-sm font-bold text-white cursor-pointer"
                >
                  Start Quiz Hub →
                </button>
                <button
                  onClick={goGamesRoot}
                  className="rounded-xl bg-rose-500 px-5 py-3 text-sm font-bold text-white cursor-pointer"
                >
                  Open Games →
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <button
                onClick={goQuizRoot}
                className={`rounded-3xl border bg-gradient-to-b p-6 text-left transition hover:-translate-y-1 cursor-pointer ${
                  dark
                    ? 'from-indigo-950/75 via-slate-900 to-slate-950 border-indigo-400/25'
                    : 'from-indigo-50 via-white to-white border-indigo-200 shadow-sm'
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="rounded-2xl bg-indigo-500/15 p-3">
                    <Trophy className="h-7 w-7 text-indigo-400" />
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400">
                    160 Qs
                  </span>
                </div>
                <h2 className="text-xl font-bold mb-1">Quiz Hub</h2>
                <p className={`text-sm mb-3 ${mutedText}`}>
                  Education (5×20), Sports (30) &amp; Politics (30).
                </p>
                <span className="text-xs font-bold uppercase text-indigo-400">Explore →</span>
              </button>
              <button
                onClick={goGamesRoot}
                className={`rounded-3xl border bg-gradient-to-b p-6 text-left transition hover:-translate-y-1 cursor-pointer ${
                  dark
                    ? 'from-rose-950/75 via-slate-900 to-slate-950 border-rose-400/25'
                    : 'from-rose-50 via-white to-white border-rose-200 shadow-sm'
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="rounded-2xl bg-rose-500/15 p-3">
                    <Gamepad2 className="h-7 w-7 text-rose-400" />
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400">
                    3×50 Lvls
                  </span>
                </div>
                <h2 className="text-xl font-bold mb-1">Arcade Games</h2>
                <p className={`text-sm mb-3 ${mutedText}`}>
                  Candy Match, Bubble Shooter &amp; Car Racer.
                </p>
                <span className="text-xs font-bold uppercase text-rose-400">Play →</span>
              </button>
              <button
                onClick={() => {
                  sound.click();
                  setMode('fitness');
                }}
                className={`rounded-3xl border bg-gradient-to-b p-6 text-left transition hover:-translate-y-1 cursor-pointer ${
                  dark
                    ? 'from-emerald-950/75 via-slate-900 to-slate-950 border-emerald-400/25'
                    : 'from-emerald-50 via-white to-white border-emerald-200 shadow-sm'
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="rounded-2xl bg-emerald-500/15 p-3">
                    <Footprints className="h-7 w-7 text-emerald-400" />
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                    Tracker
                  </span>
                </div>
                <h2 className="text-xl font-bold mb-1">Walking &amp; Fitness</h2>
                <p className={`text-sm mb-3 ${mutedText}`}>Steps, distance &amp; timer dashboard.</p>
                <span className="text-xs font-bold uppercase text-emerald-400">Open →</span>
              </button>
            </div>
          </div>
        )}

        {mode === 'quiz' && quizPhase === 'hub' && (
          <div>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Quiz Hub</h2>
              <button
                onClick={() => {
                  sound.click();
                  setMode('home');
                }}
                className={`flex items-center gap-1.5 text-sm cursor-pointer ${mutedText}`}
              >
                <ArrowLeft className="h-4 w-4" /> Home
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <button
                onClick={() => {
                  sound.click();
                  setQuizCat('education');
                  setQuizPhase('edu-subjects');
                }}
                className={`flex flex-col justify-between rounded-3xl border bg-gradient-to-b p-6 text-left transition hover:-translate-y-1 cursor-pointer ${
                  dark
                    ? 'from-indigo-950/80 via-slate-900 to-slate-950 border-indigo-400/30'
                    : 'from-indigo-50 via-white to-sky-50 border-indigo-200 shadow-sm'
                }`}
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="rounded-2xl bg-indigo-500/20 p-3">
                      <BookOpen className="h-7 w-7 text-indigo-400" />
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400">
                      5 Subjects · 100 Qs
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold mb-2">Education</h3>
                  <p className={`text-sm mb-4 ${mutedText}`}>
                    Science, Maths, History, Geography &amp; CS (School → College, 20 each).
                  </p>
                </div>
                <span className="text-xs font-bold uppercase text-indigo-400">Choose Subject →</span>
              </button>
              <button
                onClick={() => startQuiz('sports', null)}
                className={`flex flex-col justify-between rounded-3xl border bg-gradient-to-b p-6 text-left transition hover:-translate-y-1 cursor-pointer ${
                  dark ? SPORTS_META.cardDark : SPORTS_META.cardLight
                }`}
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="rounded-2xl bg-emerald-500/20 p-3">
                      <Award className="h-7 w-7 text-emerald-400" />
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        dark ? SPORTS_META.badgeDark : SPORTS_META.badgeLight
                      }`}
                    >
                      30 Qs
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold mb-2">Sports</h3>
                  <p className={`text-sm mb-4 ${mutedText}`}>{SPORTS_META.desc}</p>
                  {progress.bestQuiz.sports !== undefined && (
                    <span className="inline-block rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400 mb-3">
                      Best: {progress.bestQuiz.sports}/30
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold uppercase text-emerald-400">Start Sports →</span>
              </button>
              <button
                onClick={() => startQuiz('politics', null)}
                className={`flex flex-col justify-between rounded-3xl border bg-gradient-to-b p-6 text-left transition hover:-translate-y-1 cursor-pointer ${
                  dark ? POLITICS_META.cardDark : POLITICS_META.cardLight
                }`}
              >
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="rounded-2xl bg-amber-500/20 p-3">
                      <Scale className="h-7 w-7 text-amber-400" />
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        dark ? POLITICS_META.badgeDark : POLITICS_META.badgeLight
                      }`}
                    >
                      30 Qs
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold mb-2">Politics</h3>
                  <p className={`text-sm mb-4 ${mutedText}`}>{POLITICS_META.desc}</p>
                  {progress.bestQuiz.politics !== undefined && (
                    <span className="inline-block rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-400 mb-3">
                      Best: {progress.bestQuiz.politics}/30
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold uppercase text-amber-400">Start Politics →</span>
              </button>
            </div>
          </div>
        )}

        {mode === 'quiz' && quizPhase === 'edu-subjects' && (
          <div>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Education Subjects</h2>
              <button
                onClick={goQuizRoot}
                className={`flex items-center gap-1.5 text-sm cursor-pointer ${mutedText}`}
              >
                <ArrowLeft className="h-4 w-4" /> Quiz Hub
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {(Object.keys(EDU_SUBJECTS) as EduSubject[]).map((sk) => {
                const sub = EDU_SUBJECTS[sk];
                const best = progress.bestQuiz[`edu_${sk}`];
                return (
                  <button
                    key={sk}
                    onClick={() => startQuiz('education', sk)}
                    className={`flex flex-col justify-between rounded-2xl border bg-gradient-to-b p-5 text-left transition hover:-translate-y-1 cursor-pointer ${
                      dark ? sub.cardDark : sub.cardLight
                    }`}
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <div className={`rounded-xl p-2.5 ${dark ? 'bg-white/5' : 'bg-white shadow-sm'}`}>
                          {sub.icon}
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            dark ? sub.badgeDark : sub.badgeLight
                          }`}
                        >
                          20 Qs
                        </span>
                      </div>
                      <h3 className="text-xl font-bold mb-1">{sub.title}</h3>
                      <p className={`text-sm mb-3 ${mutedText}`}>{sub.desc}</p>
                      {best !== undefined && (
                        <span
                          className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-semibold mb-2 ${
                            dark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          Best: {best}/20
                        </span>
                      )}
                    </div>
                    <span className={`text-xs font-bold uppercase ${sub.accent}`}>
                      Start {sub.title} →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'quiz' && quizPhase === 'playing' && activeMeta && activeQ && (
          <div className="mx-auto max-w-2xl pt-4">
            <div
              className={`rounded-3xl border p-6 sm:p-8 shadow-2xl backdrop-blur-lg ${
                dark ? 'border-white/15 bg-slate-950/70' : 'border-slate-200 bg-white/85'
              }`}
            >
              <div
                className={`mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${
                  dark ? 'border-white/10' : 'border-slate-200'
                }`}
              >
                <button
                  onClick={() => {
                    sound.click();
                    setQuizPhase(quizCat === 'education' ? 'edu-subjects' : 'hub');
                  }}
                  className={`flex items-center gap-1.5 text-sm cursor-pointer ${mutedText}`}
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                      dark ? activeMeta.badgeDark : activeMeta.badgeLight
                    }`}
                  >
                    {activeMeta.title} · Q{qIndex + 1}/{activeMeta.questions.length}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      activeQ[3] === 'C'
                        ? 'bg-purple-500/20 text-purple-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {activeQ[3] === 'C' ? 'College' : 'School'}
                  </span>
                </div>
                <span className="text-sm font-bold">
                  Score: <strong className={activeMeta.accent}>{qScore}</strong>
                </span>
              </div>
              <div className="mb-6 h-1.5 overflow-hidden rounded-full bg-slate-500/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 transition-all"
                  style={{ width: `${qProgress}%` }}
                />
              </div>
              <h3 className="mb-6 text-xl sm:text-2xl font-bold">{activeQ[0]}</h3>
              <div className="grid grid-cols-1 gap-3 mb-6">
                {activeQ[1].map((opt, idx) => {
                  const isSel = qPick === idx;
                  const isRight = idx === activeQ[2];
                  let cls = dark
                    ? 'border-white/15 bg-white/5 hover:border-white/35 text-slate-100'
                    : 'border-slate-200 bg-slate-50 hover:border-indigo-400 text-slate-800';
                  if (qPick !== null) {
                    if (isRight) {
                      cls = dark
                        ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                        : 'border-emerald-500 bg-emerald-100 text-emerald-900';
                    } else if (isSel) {
                      cls = dark
                        ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                        : 'border-rose-500 bg-rose-100 text-rose-900';
                    } else {
                      cls = 'border-transparent opacity-50';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      disabled={qPick !== null}
                      onClick={() => answerQuiz(idx)}
                      className={`flex items-center justify-between rounded-xl border p-4 text-left text-sm sm:text-base font-medium cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span className="pr-3">{opt}</span>
                      {qPick !== null && isRight && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                      )}
                      {qPick !== null && isSel && !isRight && (
                        <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                      )}
                    </button>
                  );
                })}
              </div>
              {qPick !== null && (
                <button
                  onClick={nextQuizQ}
                  className="w-full rounded-xl bg-indigo-500 py-3.5 font-bold text-white cursor-pointer"
                >
                  {qIndex + 1 < activeMeta.questions.length ? 'Next Question →' : 'See Final Score'}
                </button>
              )}
            </div>
          </div>
        )}

        {mode === 'quiz' && quizPhase === 'result' && activeMeta && (
          <div className="mx-auto max-w-md pt-8">
            <div className={`rounded-3xl border p-8 text-center shadow-xl ${cardBase}`}>
              <Trophy className="mx-auto mb-3 h-14 w-14 text-amber-400" />
              <h2 className="text-2xl font-extrabold mb-1">{activeMeta.title} Done!</h2>
              <p className={`text-sm mb-5 ${mutedText}`}>
                Accuracy: {Math.round((qScore / activeMeta.questions.length) * 100)}%
              </p>
              <div className="mb-7 text-5xl font-extrabold">
                <span className={activeMeta.accent}>{qScore}</span>
                <span className={`text-3xl ${mutedText}`}> / {activeMeta.questions.length}</span>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (quizCat) startQuiz(quizCat, eduSub);
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold cursor-pointer ${
                    dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-slate-100'
                  }`}
                >
                  <RotateCcw className="h-4 w-4" /> Retry
                </button>
                <button
                  onClick={() => {
                    sound.click();
                    setQuizPhase(quizCat === 'education' ? 'edu-subjects' : 'hub');
                  }}
                  className="flex-1 rounded-xl bg-indigo-500 py-3 text-sm font-bold text-white cursor-pointer"
                >
                  {quizCat === 'education' ? 'Subjects' : 'Quiz Hub'}
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === 'games' && !activeGame && (
          <div>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-extrabold">Arcade Games (1–50 Levels)</h2>
              <button
                onClick={() => {
                  sound.click();
                  setMode('home');
                }}
                className={`flex items-center gap-1.5 text-sm cursor-pointer ${mutedText}`}
              >
                <ArrowLeft className="h-4 w-4" /> Home
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <button
  onClick={() => {
    sound.click();
    setShowRunner(true);
  }}
  className={`group relative overflow-hidden rounded-3xl border p-6 text-left transition-all hover:scale-[1.02] ${
    dark
      ? 'border-cyan-500/30 bg-gradient-to-br from-indigo-950/80 via-slate-900 to-slate-950'
      : 'border-cyan-200 bg-gradient-to-br from-cyan-50 via-white to-indigo-50 shadow-sm'
  }`}
>
  <div className="mb-4 flex items-center justify-between">
    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 text-2xl">
      🏃
    </div>
    <span className="rounded-full bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-400">
      Endless
    </span>
  </div>
  <h3 className="text-lg font-extrabold">Endless Dash</h3>
  <p className={`mt-1 text-xs ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
    No level limit! Dodge barriers, grab stars & beat your high score.
  </p>
  <div className="mt-5 text-xs font-bold tracking-wider text-cyan-400 uppercase">
    Play Now →
  </div>
</button>
<button
              onClick={() => {
                sound.click();
                setShowMathSolver(true);
              }}
              className={`group relative overflow-hidden rounded-3xl border p-6 text-left transition-all hover:scale-[1.02] ${
                dark
                  ? 'border-emerald-500/30 bg-gradient-to-br from-emerald-950/80 via-slate-900 to-slate-950'
                  : 'border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-sm'
              }`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-2xl">
                  🧮
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-400">
                  60s Speed
                </span>
              </div>
              <h3 className="text-lg font-extrabold">Math Solver</h3>
              <p className={`mt-1 text-xs ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                Race the clock across Easy, Medium & Hard mental math rounds.
              </p>
              <div className="mt-5 text-xs font-bold tracking-wider text-emerald-400 uppercase">
                Play Now →
              </div>
            </button>
            <button
              onClick={() => {
                sound.click();
                setShowLudo(true);
              }}
              className={`group relative overflow-hidden rounded-3xl border p-6 text-left transition-all hover:scale-[1.02] ${
                dark
                  ? 'border-amber-500/30 bg-gradient-to-br from-amber-950/80 via-slate-900 to-slate-950'
                  : 'border-amber-200 bg-gradient-to-br from-amber-50 via-white to-orange-50 shadow-sm'
              }`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-2xl">
                  🎲
                </div>
                <span className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-400">
                  1–4 Players
                </span>
              </div>
              <h3 className="text-lg font-extrabold">Ludo Royale</h3>
              <p className={`mt-1 text-xs ${dark ? 'text-slate-400' : 'text-slate-600'}`}>
                Classic board game with AI opponent & animated dice.
              </p>
              <div className="mt-5 text-xs font-bold tracking-wider text-amber-400 uppercase">
                Play Now →
              </div>
            </button>
              {gamesList.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    sound.click();
                    setActiveGame(g.id);
                    setGameLevel(null);
                  }}
                  className={`flex flex-col justify-between rounded-3xl border bg-gradient-to-b p-6 text-left transition hover:-translate-y-1 cursor-pointer ${g.card}`}
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <div className={`rounded-2xl p-3 ${dark ? 'bg-white/5' : 'bg-white shadow-sm'}`}>
                        {g.icon}
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          dark ? 'bg-white/10 text-white' : 'bg-slate-900 text-white'
                        }`}
                      >
                        Lvl {progress[g.id]}/{TOTAL_LEVELS}
                      </span>
                    </div>
                    <h3 className="text-2xl font-bold mb-2">{g.title}</h3>
                    <p className={`text-sm mb-4 ${mutedText}`}>{g.desc}</p>
                  </div>
                  <span className={`text-xs font-bold uppercase ${g.acc}`}>Select Level →</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'games' && activeGame && activeGame !== 'car' &&   (
          <div>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                {activeGame === 'candy'
                  ? 'Candy Match'
                  : activeGame === 'bubble'
                    ? 'Bubble Shooter'
                    : 'Car Racer'}{' '}
                — Levels 1–50
              </h2>
              <button
                onClick={goGamesRoot}
                className={`flex items-center gap-1.5 text-sm cursor-pointer ${mutedText}`}
              >
                <ArrowLeft className="h-4 w-4" /> All Games
              </button>
            </div>
            <div className={`rounded-3xl border p-5 sm:p-6 ${cardBase}`}>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5">
                {Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1).map((lvl) => {
                  const unlocked = lvl <= progress[activeGame];
                  const cleared = lvl < progress[activeGame];
                  return (
                    <button
                      key={lvl}
                      disabled={!unlocked}
                      onClick={() => {
                        sound.click();
                        setGameLevel(lvl);
                        setGameRunId((r) => r + 1);
                      }}
                      className={`flex flex-col items-center justify-center rounded-xl border py-3 font-bold ${
                        !unlocked
                          ? 'opacity-40 cursor-not-allowed border-slate-500/30'
                          : cleared
                            ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-400 cursor-pointer'
                            : 'border-indigo-400/60 bg-indigo-500/20 text-indigo-400 cursor-pointer'
                      }`}
                    >
                      <span className="text-sm">{lvl}</span>
                      {!unlocked && <Lock className="h-3 w-3 mt-0.5" />}
                      {cleared && <Star className="h-3 w-3 mt-0.5 fill-amber-400 text-amber-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {mode === 'games' && activeGame && (activeGame === 'car' || gameLevel !== null) && renderActiveGame(activeGame, gameLevel ?? 1)}
        {mode === 'fitness' && (
          <div className="mx-auto max-w-3xl pt-4">
            <h2 className="mb-8 text-center text-3xl font-extrabold">
              Walking &amp; Fitness Dashboard
            </h2>
            <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div
                className={`rounded-2xl border p-6 ${
                  dark
                    ? 'border-emerald-400/20 bg-emerald-950/25'
                    : 'border-emerald-200 bg-white shadow-sm'
                }`}
              >
                <span className="text-xs font-bold uppercase text-emerald-500">Active Steps</span>
                <div className="mt-2 text-4xl font-extrabold">{steps}</div>
              </div>
              <div
                className={`rounded-2xl border p-6 ${
                  dark ? 'border-sky-400/20 bg-sky-950/25' : 'border-sky-200 bg-white shadow-sm'
                }`}
              >
                <span className="text-xs font-bold uppercase text-sky-500">Distance</span>
                <div className="mt-2 text-4xl font-extrabold">
                  {(distanceMeters / 1000).toFixed(2)} km
                </div>
              </div>
              <div
                className={`rounded-2xl border p-6 ${
                  dark
                    ? 'border-indigo-400/20 bg-indigo-950/25'
                    : 'border-indigo-200 bg-white shadow-sm'
                }`}
              >
                <span className="text-xs font-bold uppercase text-indigo-500">Elapsed Time</span>
                <div className="mt-2 text-4xl font-extrabold">
                  {Math.floor(elapsedSeconds / 60)}m {elapsedSeconds % 60}s
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-4">
              {!isWalking ? (
                <button
                  onClick={() => {
                    sound.click();
                    setIsWalking(true);
                  }}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 font-bold text-white cursor-pointer"
                >
                  <Play className="h-4 w-4" /> Start Walk
                </button>
              ) : (
                <button
                  onClick={() => {
                    sound.click();
                    setIsWalking(false);
                  }}
                  className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-bold text-white cursor-pointer"
                >
                  <Pause className="h-4 w-4" /> Pause
                </button>
              )}
              <button
                onClick={() => {
                  sound.click();
                  setIsWalking(false);
                  setSteps(0);
                  setDistanceMeters(0);
                  setElapsedSeconds(0);
                }}
                className={`flex items-center gap-2 rounded-xl border px-6 py-3 font-bold cursor-pointer ${
                  dark ? 'border-white/15 bg-white/5' : 'border-slate-300 bg-white'
                }`}
              >
                <Square className="h-4 w-4" /> Reset
              </button>
            </div>
          </div>
        )}
      </main>
      
    </div>
  );
}