require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const axios = require('axios');

const app = express();
const port = process.env.PORT || 3000;
const httpServer = http.createServer(app);

// Socket.IO (created before routes so the webhook handler can use it)
const io = new Server(httpServer, {
  cors: { origin: '*' },
});

io.on('connection', (socket) => {
  console.log('Mobile app connected:', socket.id);
  socket.on('disconnect', () => console.log('Mobile app disconnected:', socket.id));
});

app.use(express.json());

// Log every incoming request so you can see exactly what reaches Node
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.url);
  next();
});

// Warn at startup if the token is missing
if (!process.env.META_PAGE_ACCESS_TOKEN) {
  console.warn('WARNING: META_PAGE_ACCESS_TOKEN is not set in .env');
}
if (!process.env.META_VERIFY_TOKEN) {
  console.warn('WARNING: META_VERIFY_TOKEN is not set in .env');
}

// In-memory store of received leads, and a set to ignore duplicate webhooks
const leads = [];
const seenLeadIds = new Set();

app.get('/', (req, res) => {
  res.send('UnQue Backend is working!');
});

// Returns real leads received so far (newest first)
app.get('/leads', (req, res) => {
  res.json(leads);
});

// Meta webhook verification
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.META_VERIFY_TOKEN) {
    console.log('Meta webhook verified!');
    return res.status(200).send(challenge);
  }

  console.log('Webhook verification failed');
  return res.sendStatus(403);
});

// Fetch lead details from the Graph API and push them to the app
async function processLead(leadgenId) {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/v26.0/${leadgenId}`,
      {
        params: {
          fields: 'id,created_time,field_data,form_id',
          access_token: process.env.META_PAGE_ACCESS_TOKEN,
        },
      }
    );

    const leadData = response.data;
    const fields = {};
    (leadData.field_data || []).forEach((field) => {
      fields[field.name] = field.values?.[0] || '';
    });

    const lead = {
      id: leadData.id,
      createdTime: leadData.created_time,
      formId: leadData.form_id,
      name:
        fields.full_name ||
        `${fields.first_name || ''} ${fields.last_name || ''}`.trim() ||
        'Not provided',
      email: fields.email || 'Not provided',
      phone: fields.phone_number || fields.phone || 'Not provided',
    };

    console.log('Actual lead fetched:', lead);

    leads.unshift(lead);
    io.emit('newLead', lead);
    console.log('newLead emitted to', io.engine.clientsCount, 'client(s)');
  } catch (error) {
    // Allow a retry if the fetch failed
    seenLeadIds.delete(leadgenId);
    console.log(
      'Lead fetching failed:',
      JSON.stringify(error.response?.data || error.message)
    );
  }
}

// Meta webhook notifications
app.post('/webhook', (req, res) => {
  console.log('Meta webhook notification received:');
  console.log(JSON.stringify(req.body));

  // Respond to Meta immediately
  res.sendStatus(200);

  if (req.body.object !== 'page') return;

  (req.body.entry || []).forEach((entry) => {
    (entry.changes || []).forEach((change) => {
      if (change.field !== 'leadgen') return;

      const leadgenId = change.value?.leadgen_id;
      if (!leadgenId) return;

      // Meta can retry a webhook; ignore duplicates
      if (seenLeadIds.has(leadgenId)) {
        console.log('Duplicate lead ignored:', leadgenId);
        return;
      }
      seenLeadIds.add(leadgenId);

      console.log('Lead ID received:', leadgenId);
      processLead(leadgenId);
    });
  });
});

httpServer.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});