import express from 'express';
import { PrismaClient } from '@prisma/client';
import { create } from 'superstruct';
import { assert } from 'superstruct';
import { CreateProduct, CreaterUser, PatchProduct, PatchUser } from './struct.js';

const app = express();
app.use(express.json());

const prisma = new PrismaClient();

//users
app.get('/users', async (req, res) => {
  const { offset = 0, limit = 10, order = 'newest' } = req.query;
  let orderBy;
  switch (order) {
    case 'oldest':
      orderBy = { createdAt: 'asc' };
    case 'newest':
      orderBy = { createdAt: 'desc' };
      break;
    default:
      orderBy = { createdAt: 'desc' };
  }
  const users = await prisma.user.findMany({
    orderBy,
    skip: parseInt(offset),
    take: parseInt(limit),
  });

  res.send(users);
});

app.get('/users/:id', async (req, res) => {
  const id = req.params.id;
  const user = await prisma.user.findUnique({
    where: { id },
  });
  console.log(user);
  if (user) {
    res.send(user);
  } else {
    res.status(404).send({ message: 'cannot find given id' });
  }
});

app.post('/users', async (req, res) => {
  const data = req.body;
  assert(data, CreaterUser);
  const { userPreference, ...userFields } = req.body;

  const user = await prisma.user.create({
    data: {
      ...userFields,
      userPreference: {
        create: {
          receiveEmail: userPreference.receiveEmail,
        },
      },
    },
    include: {
      userPreference: true,
    },
  });
  // const user = await prisma.user.create({
  //   data, //쇼트핸드
  // });
  res.status(201).send(user);
});

app.patch('/users/:id', async (req, res) => {
  const { id } = req.params;
  //const id = req.params.id
  const data = req.body;
  assert(data, PatchUser);
  const user = await prisma.user.update({
    where: { id },
    data, // 쇼트핸드 data:data
  });
  res.send(user);
});

app.delete('/users/:id', async (req, res) => {
  const { id } = req.params;
  const user = await prisma.user.delete({
    where: { id },
  });
  res.send(user);
});

//product
app.get('/products', async (req, res) => {
  const { offset = 0, limit = 0, order = 'newest', category } = req.query;
  let orderBy;
  switch (order) {
    case 'priceLowest':
      orderBy = { price: 'asc' };
      break;
    case 'priceHighest':
      orderBy = { createdAt: 'desc' };
      break;
    case 'oldest':
      orderBy = { createdAt: 'asc' };
      break;
    case 'newest':
      orderBy = { createdAt: 'desc' };
      break;
    default:
      orderBy = { createAt: 'desc' };
  }
  const where = category ? { category: category } : {};
  const product = await prisma.product.findMany({
    where,
    orderBy,
    skip: parseInt(offset),
    take: parseInt(limit),
  });
  res.send(product);
});

app.get('/products/:id', async (req, res) => {
  const id = req.params.id;
  const product = await prisma.product.findUnique({
    where: { id },
  });
  if (product) {
    res.send(product);
  } else {
    res.status(404).send('응 없어');
  }
});

app.post('/products', async (req, res) => {
  const data = req.body;
  assert(data, CreateProduct);

  const product = await prisma.product.create({
    data: data,
  });
  res.status(201).send(user);
});

app.patch('/products/:id', async (req, res) => {
  const id = req.params.id;
  const data = req.body;
  assert(data, PatchProduct);
  const product = await prisma.product.update({
    where: { id: id },
    data: data,
  });
  console.log(product);
  res.send(product);
});

app.delete('/products/:id', async (req, res) => {
  const { id } = req.params;
  const data = await prisma.product.delete({
    where: { id },
  });
  res.send(data);
});

app.listen(process.env.PORT || 3000, () => console.log(`server started`));
