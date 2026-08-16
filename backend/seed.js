require("dotenv").config();
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;
if (!MONGO_URI) {
  console.error("Error: MONGO_URI is missing in backend .env");
  process.exit(1);
}

const QuestionSchema = new mongoose.Schema({
  prompt: String,
  optionA: String,
  optionB: String,
  optionC: String,
  optionD: String,
  correctOption: String,
});

const QuizSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  title: { type: String, required: true },
  description: String,
  timerSeconds: { type: Number, default: 15 },
  isPublic: { type: Boolean, default: true },
  topic: String,
  questions: [QuestionSchema],
  createdAt: { type: Date, default: Date.now },
});

const Quiz = mongoose.model("Quiz", QuizSchema);

const quizzesData = [
  {
    title: "Math (Intermediate)",
    description: "An intermediate level math quiz covering algebra, geometry, and basic calculus.",
    timerSeconds: 15,
    isPublic: true,
    topic: "Math (Intermediate)",
    questions: [
      {
        prompt: "What is the value of 5! (5 factorial)?",
        optionA: "60",
        optionB: "120",
        optionC: "24",
        optionD: "720",
        correctOption: "B"
      },
      {
        prompt: "What is the derivative of x^2 + 3x - 5?",
        optionA: "2x + 3",
        optionB: "x + 3",
        optionC: "2x - 5",
        optionD: "3x",
        correctOption: "A"
      },
      {
        prompt: "Solve for x: 3x - 7 = 14.",
        optionA: "5",
        optionB: "6",
        optionC: "7",
        optionD: "8",
        correctOption: "C"
      },
      {
        prompt: "What is the area of a circle with radius 7? (Use pi = 22/7)",
        optionA: "44",
        optionB: "154",
        optionC: "49",
        optionD: "98",
        correctOption: "B"
      },
      {
        prompt: "If a triangle has sides of length 3, 4, and 5, what is its area?",
        optionA: "6",
        optionB: "12",
        optionC: "10",
        optionD: "7.5",
        correctOption: "A"
      },
      {
        prompt: "What is the value of log10(1000)?",
        optionA: "2",
        optionB: "3",
        optionC: "4",
        optionD: "10",
        correctOption: "B"
      },
      {
        prompt: "What is the sum of angles in a hexagon?",
        optionA: "360",
        optionB: "540",
        optionC: "720",
        optionD: "900",
        correctOption: "C"
      },
      {
        prompt: "What is the next number in the Fibonacci sequence: 1, 1, 2, 3, 5, 8, 13, ...?",
        optionA: "18",
        optionB: "20",
        optionC: "21",
        optionD: "25",
        correctOption: "C"
      },
      {
        prompt: "What is the slope of the line parallel to y = -4x + 7?",
        optionA: "4",
        optionB: "-4",
        optionC: "7",
        optionD: "1/4",
        correctOption: "B"
      },
      {
        prompt: "If 2^x = 64, what is x?",
        optionA: "5",
        optionB: "6",
        optionC: "7",
        optionD: "8",
        correctOption: "B"
      },
      {
        prompt: "What is the square root of 225?",
        optionA: "13",
        optionB: "14",
        optionC: "15",
        optionD: "16",
        correctOption: "C"
      },
      {
        prompt: "What is the probability of rolling a sum of 7 with two fair 6-sided dice?",
        optionA: "1/6",
        optionB: "1/12",
        optionC: "1/36",
        optionD: "5/36",
        correctOption: "A"
      },
      {
        prompt: "What is the value of cos(0)?",
        optionA: "0",
        optionB: "1",
        optionC: "-1",
        optionD: "0.5",
        correctOption: "B"
      },
      {
        prompt: "Evaluate: (16)^(3/4).",
        optionA: "4",
        optionB: "6",
        optionC: "8",
        optionD: "12",
        correctOption: "C"
      },
      {
        prompt: "A car travels at 60 mph. How many miles does it travel in 45 minutes?",
        optionA: "40",
        optionB: "45",
        optionC: "30",
        optionD: "50",
        correctOption: "B"
      }
    ]
  },
  {
    title: "Marvel Cinematic Universe",
    description: "Test your knowledge of the Marvel Cinematic Universe movies, characters, and storylines.",
    timerSeconds: 10,
    isPublic: true,
    topic: "Marvel Cinematic Universe",
    questions: [
      {
        prompt: "What is the real name of Iron Man?",
        optionA: "Steve Rogers",
        optionB: "Tony Stark",
        optionC: "Bruce Banner",
        optionD: "Peter Parker",
        correctOption: "B"
      },
      {
        prompt: "Which Infinity Stone is contained within Loki's scepter?",
        optionA: "Space Stone",
        optionB: "Mind Stone",
        optionC: "Power Stone",
        optionD: "Time Stone",
        correctOption: "B"
      },
      {
        prompt: "What is the name of Thor's home realm?",
        optionA: "Asgard",
        optionB: "Midgard",
        optionC: "Jotunheim",
        optionD: "Vanaheim",
        correctOption: "A"
      },
      {
        prompt: "Who is the main villain in 'Avengers: Age of Ultron'?",
        optionA: "Thanos",
        optionB: "Loki",
        optionC: "Ultron",
        optionD: "Hela",
        correctOption: "C"
      },
      {
        prompt: "What planet is Star-Lord from?",
        optionA: "Earth",
        optionB: "Xandar",
        optionC: "Hala",
        optionD: "Sovereign",
        correctOption: "A"
      },
      {
        prompt: "What is Black Panther's real name?",
        optionA: "M'Baku",
        optionB: "T'Challa",
        optionC: "N'Jadaka",
        optionD: "Shuri",
        correctOption: "B"
      },
      {
        prompt: "Which character is Thanos's adoptive daughter?",
        optionA: "Nebula",
        optionB: "Gamora",
        optionC: "Both Gamora and Nebula",
        optionD: "Mantis",
        correctOption: "C"
      },
      {
        prompt: "What is Captain America's shield made of?",
        optionA: "Adamantium",
        optionB: "Vibranium",
        optionC: "Uru",
        optionD: "Titanium",
        correctOption: "B"
      },
      {
        prompt: "Who directed the first Avengers movie (2012)?",
        optionA: "Jon Favreau",
        optionB: "Joss Whedon",
        optionC: "Russo Brothers",
        optionD: "James Gunn",
        correctOption: "B"
      },
      {
        prompt: "In which movie did Spider-Man make his MCU debut?",
        optionA: "Spider-Man: Homecoming",
        optionB: "Avengers: Age of Ultron",
        optionC: "Captain America: Civil War",
        optionD: "Iron Man 3",
        correctOption: "C"
      },
      {
        prompt: "What is the name of the AI that Tony Stark created to replace JARVIS?",
        optionA: "FRIDAY",
        optionB: "EDITH",
        optionC: "KAREN",
        optionD: "HELEN",
        correctOption: "A"
      },
      {
        prompt: "Who plays the character of Doctor Strange?",
        optionA: "Benedict Cumberbatch",
        optionB: "Chris Pratt",
        optionC: "Tom Hiddleston",
        optionD: "Mark Ruffalo",
        correctOption: "A"
      },
      {
        prompt: "What species is Groot?",
        optionA: "Flora Colossus",
        optionB: "Kree",
        optionC: "Skrull",
        optionD: "Xenomorph",
        correctOption: "A"
      },
      {
        prompt: "Where did Wanda and Vision live in Wandavision?",
        optionA: "Westview",
        optionB: "Eastview",
        optionC: "New York",
        optionD: "Sokovia",
        correctOption: "A"
      },
      {
        prompt: "What is the name of the organization that Captain America discovers has infiltrated SHIELD?",
        optionA: "Hydra",
        optionB: "AIM",
        optionC: "Ten Rings",
        optionD: "Roxxon",
        correctOption: "A"
      }
    ]
  },
  {
    title: "Science (Intermediate)",
    description: "Test your understanding of physics, chemistry, and biology concepts.",
    timerSeconds: 10,
    isPublic: true,
    topic: "Science (Intermediate)",
    questions: [
      {
        prompt: "What is the chemical symbol for Gold?",
        optionA: "Ag",
        optionB: "Au",
        optionC: "Fe",
        optionD: "Pb",
        correctOption: "B"
      },
      {
        prompt: "What is the process by which plants make their own food?",
        optionA: "Respiration",
        optionB: "Photosynthesis",
        optionC: "Transpiration",
        optionD: "Fermentation",
        correctOption: "B"
      },
      {
        prompt: "Which planet is known as the Red Planet?",
        optionA: "Venus",
        optionB: "Mars",
        optionC: "Jupiter",
        optionD: "Saturn",
        correctOption: "B"
      },
      {
        prompt: "What is the main gas found in Earth's atmosphere?",
        optionA: "Oxygen",
        optionB: "Nitrogen",
        optionC: "Carbon Dioxide",
        optionD: "Hydrogen",
        correctOption: "B"
      },
      {
        prompt: "What is the powerhouse of the cell?",
        optionA: "Nucleus",
        optionB: "Ribosome",
        optionC: "Mitochondria",
        optionD: "Golgi Apparatus",
        correctOption: "C"
      },
      {
        prompt: "What temperature does water boil at in Celsius?",
        optionA: "90 °C",
        optionB: "100 °C",
        optionC: "120 °C",
        optionD: "80 °C",
        correctOption: "B"
      },
      {
        prompt: "Which scientist formulated the theory of general relativity?",
        optionA: "Isaac Newton",
        optionB: "Albert Einstein",
        optionC: "Galileo Galilei",
        optionD: "Stephen Hawking",
        correctOption: "B"
      },
      {
        prompt: "What is the hardest natural substance on Earth?",
        optionA: "Gold",
        optionB: "Iron",
        optionC: "Diamond",
        optionD: "Quartz",
        correctOption: "C"
      },
      {
        prompt: "How many bones are there in an adult human body?",
        optionA: "206",
        optionB: "208",
        optionC: "300",
        optionD: "215",
        correctOption: "A"
      },
      {
        prompt: "What is the speed of light in a vacuum (approximate)?",
        optionA: "300,000 km/s",
        optionB: "150,000 km/s",
        optionC: "3,000 km/s",
        optionD: "30,000 km/s",
        correctOption: "A"
      },
      {
        prompt: "Which planet in our solar system has the most moons?",
        optionA: "Jupiter",
        optionB: "Saturn",
        optionC: "Uranus",
        optionD: "Neptune",
        correctOption: "B"
      },
      {
        prompt: "What is the pH level of pure water?",
        optionA: "5",
        optionB: "7",
        optionC: "9",
        optionD: "6",
        correctOption: "B"
      },
      {
        prompt: "Which blood type is known as the universal donor?",
        optionA: "A positive",
        optionB: "O negative",
        optionC: "B negative",
        optionD: "AB positive",
        correctOption: "B"
      },
      {
        prompt: "What gas do humans release when they breathe out?",
        optionA: "Oxygen",
        optionB: "Carbon Dioxide",
        optionC: "Carbon Monoxide",
        optionD: "Nitrogen",
        correctOption: "B"
      },
      {
        prompt: "Which organ in the human body produces insulin?",
        optionA: "Liver",
        optionB: "Pancreas",
        optionC: "Kidney",
        optionD: "Stomach",
        correctOption: "B"
      }
    ]
  },
  {
    title: "General Knowledge",
    description: "An engaging quiz covering history, geography, arts, and general trivia.",
    timerSeconds: 10,
    isPublic: true,
    topic: "General Knowledge",
    questions: [
      {
        prompt: "Which country is home to the Kangaroo?",
        optionA: "South Africa",
        optionB: "Australia",
        optionC: "New Zealand",
        optionD: "Kenya",
        correctOption: "B"
      },
      {
        prompt: "Who painted the Mona Lisa?",
        optionA: "Vincent van Gogh",
        optionB: "Leonardo da Vinci",
        optionC: "Pablo Picasso",
        optionD: "Michelangelo",
        correctOption: "B"
      },
      {
        prompt: "What is the capital of Japan?",
        optionA: "Seoul",
        optionB: "Beijing",
        optionC: "Tokyo",
        optionD: "Bangkok",
        correctOption: "C"
      },
      {
        prompt: "Which is the largest ocean on Earth?",
        optionA: "Atlantic Ocean",
        optionB: "Indian Ocean",
        optionC: "Pacific Ocean",
        optionD: "Arctic Ocean",
        correctOption: "C"
      },
      {
        prompt: "How many colors are there in a rainbow?",
        optionA: "6",
        optionB: "7",
        optionC: "8",
        optionD: "5",
        correctOption: "B"
      },
      {
        prompt: "Which is the smallest country in the world?",
        optionA: "Monaco",
        optionB: "San Marino",
        optionC: "Vatican City",
        optionD: "Liechtenstein",
        correctOption: "C"
      },
      {
        prompt: "What is the currency of the United Kingdom?",
        optionA: "Euro",
        optionB: "Pound Sterling",
        optionC: "Dollar",
        optionD: "Franc",
        correctOption: "B"
      },
      {
        prompt: "Which year did World War II end?",
        optionA: "1918",
        optionB: "1939",
        optionC: "1945",
        optionD: "1950",
        correctOption: "C"
      },
      {
        prompt: "Who wrote the play 'Romeo and Juliet'?",
        optionA: "Charles Dickens",
        optionB: "William Shakespeare",
        optionC: "Mark Twain",
        optionD: "Jane Austen",
        correctOption: "B"
      },
      {
        prompt: "Which planet is closest to the Sun?",
        optionA: "Venus",
        optionB: "Earth",
        optionC: "Mercury",
        optionD: "Mars",
        correctOption: "C"
      },
      {
        prompt: "Which is the tallest mountain in the world?",
        optionA: "K2",
        optionB: "Mount Everest",
        optionC: "Kangchenjunga",
        optionD: "Mount Kilimanjaro",
        correctOption: "B"
      },
      {
        prompt: "What is the primary language spoken in Brazil?",
        optionA: "Spanish",
        optionB: "Portuguese",
        optionC: "English",
        optionD: "French",
        correctOption: "B"
      },
      {
        prompt: "Which instrument is used to measure temperature?",
        optionA: "Barometer",
        optionB: "Thermometer",
        optionC: "Hygrometer",
        optionD: "Altimeter",
        correctOption: "B"
      },
      {
        prompt: "Who was the first person to step on the Moon?",
        optionA: "Buzz Aldrin",
        optionB: "Neil Armstrong",
        optionC: "Yuri Gagarin",
        optionD: "Michael Collins",
        correctOption: "B"
      },
      {
        prompt: "Which is the largest hot desert in the world?",
        optionA: "Gobi",
        optionB: "Sahara",
        optionC: "Kalahari",
        optionD: "Mojave",
        correctOption: "B"
      }
    ]
  },
  {
    title: "World Geography",
    description: "Challenge your geographical skills with questions about rivers, capitals, lakes, and countries.",
    timerSeconds: 10,
    isPublic: true,
    topic: "World Geography",
    questions: [
      {
        prompt: "Which river is the longest in the world?",
        optionA: "Amazon River",
        optionB: "Nile River",
        optionC: "Yangtze River",
        optionD: "Mississippi River",
        correctOption: "B"
      },
      {
        prompt: "Which country has the largest population in the world?",
        optionA: "United States",
        optionB: "China",
        optionC: "India",
        optionD: "Indonesia",
        correctOption: "C"
      },
      {
        prompt: "What is the capital of France?",
        optionA: "Rome",
        optionB: "Madrid",
        optionC: "Paris",
        optionD: "Berlin",
        correctOption: "C"
      },
      {
        prompt: "Which continent is the Sahara desert located in?",
        optionA: "Asia",
        optionB: "Africa",
        optionC: "South America",
        optionD: "Australia",
        correctOption: "B"
      },
      {
        prompt: "What is the capital of Australia?",
        optionA: "Sydney",
        optionB: "Melbourne",
        optionC: "Canberra",
        optionD: "Brisbane",
        correctOption: "C"
      },
      {
        prompt: "Which country is also known as the Land of the Rising Sun?",
        optionA: "China",
        optionB: "South Korea",
        optionC: "Japan",
        optionD: "Thailand",
        correctOption: "C"
      },
      {
        prompt: "What is the capital of Canada?",
        optionA: "Toronto",
        optionB: "Vancouver",
        optionC: "Ottawa",
        optionD: "Montreal",
        correctOption: "C"
      },
      {
        prompt: "Which country is shaped like a boot?",
        optionA: "Greece",
        optionB: "Italy",
        optionC: "Spain",
        optionD: "Portugal",
        correctOption: "B"
      },
      {
        prompt: "Which is the largest country in South America by area?",
        optionA: "Argentina",
        optionB: "Brazil",
        optionC: "Peru",
        optionD: "Colombia",
        correctOption: "B"
      },
      {
        prompt: "What body of water separates the United Kingdom from France?",
        optionA: "North Sea",
        optionB: "English Channel",
        optionC: "Irish Sea",
        optionD: "Baltic Sea",
        correctOption: "B"
      },
      {
        prompt: "Which US state is the largest by area?",
        optionA: "Texas",
        optionB: "California",
        optionC: "Alaska",
        optionD: "Montana",
        correctOption: "C"
      },
      {
        prompt: "In which country is Mount Kilimanjaro located?",
        optionA: "Kenya",
        optionB: "Tanzania",
        optionC: "Ethiopia",
        optionD: "Uganda",
        correctOption: "B"
      },
      {
        prompt: "What is the capital of Italy?",
        optionA: "Florence",
        optionB: "Venice",
        optionC: "Rome",
        optionD: "Milan",
        correctOption: "C"
      },
      {
        prompt: "Which ocean lies between Europe and North America?",
        optionA: "Pacific Ocean",
        optionB: "Indian Ocean",
        optionC: "Atlantic Ocean",
        optionD: "Arctic Ocean",
        correctOption: "C"
      },
      {
        prompt: "Which country has the most natural lakes?",
        optionA: "United States",
        optionB: "Canada",
        optionC: "Russia",
        optionD: "Brazil",
        correctOption: "B"
      }
    ]
  }
];

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log("Connected to MongoDB Atlas for seeding.");
    for (const quizData of quizzesData) {
      // Remove existing quiz with the same title to avoid duplicates
      await Quiz.deleteOne({ title: quizData.title });
      console.log(`Deleted existing quiz with title: "${quizData.title}" (if any)`);

      // Create new quiz
      await Quiz.create(quizData);
      console.log(`Successfully seeded quiz: "${quizData.title}"`);
    }
    console.log("Database seeding completed successfully.");
    process.exit(0);
  })
  .catch(err => {
    console.error("Database connection or seeding error:", err);
    process.exit(1);
  });
