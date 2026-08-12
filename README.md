# Playful Quizzes

By using MERN Stack. Let's create a modern looking web application for creating Quiz called QuizMaker. 

Dark mode: #01757A, #B6ACAD, #F6C0A6, #F8EBCF, #E57734, #3E2922

Light Mode: #80EE98, #46DFB1, #09D1C7, #15919B, #0C6478, #213A58

Main Dashboard: On the Navbar, let's have a few button like Quizzes, Join Game, Login and Light and Dark mode toggle button.

- Quizzes Button: Hitting this button we'll take you to a new landing page where there are already pre-existing Quizzes of various topics. and there will also be a button called as Create a New quiz. When clicked on that button it opens up a new landing page. Where there are multiple text fields such as "enter the Quiz Title", "Description (Optional)", Question 1 ("Enter the your Question here"), and 4 options A (Enter the option), B (Enter the option), C (Enter the option), D (Enter the option) and another field of what is the right option and a button below that "+ Add another Question" and "Publish Quiz". When that "+ Add another Question" is hit. It will now ask you to enter Question 2 and so forth. Hittin the "Publish Quiz" button is an indication that the user has created all the Question and it's options and also inputed the right options and now the game is ready to play. and the program is going to ask to set a timer for each question. 5 seconds, 10 seconds, 15 seconds or 30 seconds.

- Join Game Button: Hitting this button will open up a pop up window asking the user to enter the 6 Digit PIN to join the game, Once the user enters the right 6 Digit PIN, the game is gonna ask him his name, after entering his name. The user will be redirected to the respective game.

- Log in Button: Hitting this button will take you a different landing page for Log in where there is a toggle button for Light/Dark mode. There are 2 text fields "Enter your registered Email address" and "Enter your password" and a Log in button. and underneath that there is a button "Sign in using Google" and underneath that is a hyperlink for "Create an Account" When clicked on the same page the text fields switched to "Enter your First Name", "Enter your Last name", "Enter your Email Address", "Enter your password", "Re-enter your password" and a Sign in button. and underneath that there is another button called "Sign in through Google" and underneath that there is hyperlink for "Already have an Account? Log in"

Developers Note #1: If the user is not logged in, any quizzes they create, will disappear once they close the app. If the user doesn't close the app, It will reset after 6 hours.

User Dashboard:
- When the user has completed their account creation. Their Dashboard look should like, On the top it should greet them saying "Welcome back, {user_firstName}" and underneath that, we need to have multiple square boxes buttons such as "Create Quiz", "Add Players", "See Stats" and underneath that the user can see any quizzes they have created and saved before.
- Create Quiz Button: This should have the same thing as the Create Quiz Button as explained above. But one additional thing is that, once the user has created the quiz, they get an option to save it to their Dashboard as their private creation by clicking the "Save Quiz" button.
- Add Players button: When a user clicks this button from their dashboard, a pop up window opens up asking the user to select how many players they wanna add to this Quiz and a text field is there for them to enter the number. Once the number is entered it'll ask them to enter a 6 Digit Room PIN. Once the user enters the room PIN the program should scan if there are any Active Games using that same PIN. If yes, notify the user and ask them to Create another or else let the program create a new 6 Digit PIN making sure that the generated PIN is not being used from anyone else. Once the PIN is selected it should have a share option when that is option is clicked it should auto copy a message to be send the user's friends something like 
"✨ Quiz Room Invitation

{user_firstName} has created a Quiz Room! 🎯

🔑 Room PIN: {room_pin}

To join:

Click “Join Room”
Enter the Room PIN
Enter your name
Get ready to play! 🏆

Good luck & have fun! 🎉"


- See Stats: When this button is clicked it should open up a new landing pages showing user their stats in a graphical representation. And on the side there should be a small drop down menu to switch stats from Number of Quizzes created, Total Question, How many Answered correctly, How many answered Incorrectly, In a team setting among the players invited by you what is thier ranking and all. There should also be a button to screenshot thier stats if they wanna post on social media like Instagram or Snapchat or anywhere.

Developer Notes #2:
- Let's also create a test account in the program Email: allen@admin.com and Password: admin@123
- For the Database, I have already created a MongoDB Atlas Cluster. So create a backend .env file for that where i can just paste the URI

Let's also create a Administration Dashboard.
- Admin Logs in using the normal Log in method using his admin email and password as mentioned in the Developer Notes #2.
- Admin Dashboard should start with a greeting message like "Welcome back, Allen!" and underneath that it should say "Admin level Access".
- We need to have a few buttons like "See all Members", "See all Quizzes", "Analytics"
- See all Members: When this button is clicked, In an SQL Format, it should show all the users in the format: S.no First Name, Last Name, Email Address, Date of Joining, Number of Quizzes created, Number of people the user has Invited.
- Analytics: This info should be displayed in a Graphical representation of Members Joining, People Visiting the Site to play, How are many quizzes are being made, How often are people playing

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fa9fcee4-de07-4370-8d05-0ea2a675db96).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
