# Health App - MVP

A health app that consumes Garmin data via Android Health Connect, processes workout information, and presents it as an avatar-based game.

## Architecture

- **Android App**: Thin client that reads health data via Android Health Connect
- **Backend Service**: Node.js/TypeScript API that processes and stores workout data
- **Frontend**: Canvas-based avatar game that levels up based on workout stats

## Project Structure

```
healthApp/
├── src/                    # Backend TypeScript source
│   ├── types/             # TypeScript interfaces
│   ├── services/          # Business logic services
│   └── routes/            # API endpoints
├── public/                 # Frontend static files
│   ├── js/                # Game JavaScript
│   └── index.html         # Main HTML file
├── android/                # Android app
│   └── app/               # Android application code
├── package.json            # Backend dependencies
├── tsconfig.json          # TypeScript configuration
└── README.md              # This file
```

## Features

### Backend
- In-memory workout data storage
- Workout processing with scoring algorithms
- RESTful API endpoints
- Serves frontend static files

### Frontend
- Canvas-based avatar rendering
- Dynamic stats display
- Level progression system
- Responsive design

### Android App
- Health Connect integration
- Background sync service
- Workout data extraction
- Manual sync capability

## Setup Instructions

### Prerequisites
- Node.js 18+ 
- Android Studio (for Android development)
- Android device/emulator with API 26+

### Backend Setup

1. Install dependencies:
```bash
npm install
```

2. Build the project:
```bash
npm run build
```

3. Start the development server:
```bash
npm run dev
```

The backend will be available at `http://localhost:3000`

### Frontend

The frontend is automatically served by the backend at the same URL. Open `http://localhost:3000` in your browser.

### Android App

1. Open the `android/` folder in Android Studio
2. Sync Gradle files
3. Build and run on your device/emulator

**Note**: The Android app requires Health Connect to be installed and configured on the device.

## API Endpoints

### Workouts
- `POST /api/workouts` - Add a new workout
- `GET /api/workouts/:userId` - Get workouts for a user

### Stats
- `GET /api/stats/:userId` - Get user stats
- `GET /api/stats` - Get all user stats (debug)

### Health
- `GET /health` - Service health check

## Data Flow

1. **Data Collection**: Android app reads workout data from Health Connect
2. **Data Transmission**: Workout data sent to backend API
3. **Data Processing**: Backend processes workouts and calculates scores
4. **Data Storage**: Processed data stored in memory (MVP)
5. **Data Display**: Frontend fetches and displays user stats
6. **Avatar Rendering**: Canvas renders avatar based on workout stats

## Workout Scoring Algorithm

The MVP uses a simple scoring system:

- **Strength**: Based on max heart rate, inverse duration, and calories
- **Speed**: Based on average heart rate, duration, and calories  
- **Endurance**: Based on average heart rate, duration, and calories

Scores are normalized and weighted to create balanced progression.

## Development Notes

### Backend
- Uses Express.js with TypeScript
- In-memory storage for MVP validation
- CORS enabled for cross-origin requests
- Helmet.js for security headers

### Frontend
- Pure JavaScript/HTML5 Canvas
- No external dependencies
- Responsive design with CSS Grid/Flexbox
- Real-time animation with requestAnimationFrame

### Android
- Kotlin-based implementation
- Health Connect client library
- WorkManager for background sync
- Foreground service for continuous monitoring

## Deployment

### Heroku
The backend is designed to run on Heroku:

1. Create a new Heroku app
2. Set buildpack to `heroku/nodejs`
3. Deploy the backend code
4. The frontend will be served automatically

### Environment Variables
- `PORT`: Server port (Heroku sets this automatically)

## Future Enhancements

- Persistent database storage
- User authentication system
- More sophisticated workout scoring
- Enhanced avatar customization
- Social features
- Push notifications
- Offline support

## Troubleshooting

### Backend Issues
- Check Node.js version (18+ required)
- Ensure all dependencies are installed
- Check console for TypeScript compilation errors

### Frontend Issues
- Verify backend is running
- Check browser console for JavaScript errors
- Ensure canvas is supported by browser

### Android Issues
- Verify Health Connect is installed
- Check device API level (26+ required)
- Ensure all permissions are granted
- Check logcat for detailed error messages

## Contributing

This is an MVP project. The architecture is designed to be easily extensible:

- Add new workout types in the types folder
- Extend scoring algorithms in the workout processor
- Add new API endpoints in the routes folder
- Enhance the avatar game in the frontend JavaScript

## License

This project is for MVP development purposes.
