import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db';
import { getEnvVariable } from './utils/helpers';
import cookieParser from 'cookie-parser';
import webpush from 'web-push';
import dotenv from 'dotenv';
import { SubscriptionModel } from './models/Subscription';

const app = express();
const PORT = process.env.PORT || 3000;

// Connect Database
connectDB();
dotenv.config();

// Middlewares
app.use(
  cors({
    origin: [getEnvVariable('FRONT_END_URL')],
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

let subscriptions: any[] = [];
console.log('subscriptions', subscriptions);

const vapidKeys = webpush.generateVAPIDKeys();
console.log(vapidKeys);

const publicKey = process.env.VAPID_PUBLIC_KEY!;
const privateKey = process.env.VAPID_PRIVATE_KEY!;

webpush.setVapidDetails('mailto:sonavbinu567@gmail.com', publicKey, privateKey);

//save subscription
app.post('/subscribe', async (req, res) => {
  const subscription = req.body.subscription;
  try {
    await SubscriptionModel.create(subscription);
    res.status(201).json({ message: 'Subscribed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to save subscription' });
  }
});

//send notification to all
app.post('/send', async (req, res) => {
  const payload = JSON.stringify({
    title: 'New video alert!',
    body: 'Check out our latest video on youtube!',
  });
  subscriptions.forEach(async (subscriber, index) => {
    try {
      await webpush.sendNotification(subscriber, payload);
    } catch (error: any) {
      console.error('Push error:', error);
      subscriptions.splice(index, 1);
    }
  });
  res.status(200).json({ message: 'Notification sent' });
});

// Root
app.get('/', async (_req, res) => {
  res.send('Hai there, API is running...');
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Swagger->http://localhost:3000/api-docs`);
});
