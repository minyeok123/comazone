import express from 'express';
import { PrismaClient } from '@prisma/client';
import { create } from 'superstruct';
import { assert } from 'superstruct';
import { CreateProduct, CreaterUser, CreateOrder, PatchProduct, PatchUser } from './struct.js';

const app = express();
app.use(express.json());

const prisma = new PrismaClient();

function asyncHandler(handler) {
  return async function (req, res) {
    try {
      await handler(req, res);
    } catch (e) {
      console.log(e);
      if (e.code === 'p2025') {
        res.sendStatus(404);
      } else {
        res.status(500).send({ message: e.message });
      }
    }
  };
}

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
    include: {
      userPreference: true,
    },
  });

  res.send(users);
});

app.get(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const id = req.params.id;

    const user = await prisma.user.findUniqueOrThrow({
      include: { userPreference: true },
      where: { id },
    });

    res.send(user);
  }),
);

app.post('/users', async (req, res) => {
  assert(req.body, CreaterUser);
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
  assert(req.body, PatchUser);
  const { userPreference, ...userFields } = req.body;
  const user = await prisma.user.update({
    where: { id },
    data: {
      ...userFields,
      userPreference: {
        update: userPreference,
      },
    },
    include: {
      userPreference: true,
    },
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
  res.status(201).send(product);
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

//orders
app.get('/orders', async (req, res) => {
  const data = await prisma.order.findMany();
  res.send(data);
});

app.post('/orders', async (req, res) => {
  assert(req.body, CreateOrder);

  const { orderItems, ...orderPropertis } = req.body;

  const productIds = orderItems.map((orderItem) => orderItem.productId);

  function getQuantity(productId) {
    const orderItem = orderItems.find((orderItem) => orderItem.productId === productId);
    return orderItem.quantity;
  }

  //재고가 충분한가?
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });

  const isSufficientsStock = products.every((product) => {
    const { id, stock } = product;
    return stock >= getQuantity(id);
  });

  if (!isSufficientsStock) {
    return res.status(500).send({ message: 'insufficient stock' });
  }

  //트랙션
  const quries = productIds.map((id) => {
    return prisma.product.update({
      where: { id },
      data: { stock: { decrement: getQuantity(id) } },
    });
  });
  //[Promise,Promise,Promise]

  //주문 생성
  const [order] = await prisma.$transaction([
    prisma.order.create({
      data: {
        ...orderPropertis,
        orderItems: {
          create: orderItems,
        },
      },
      include: {
        orderItems: true,
      },
    }),
  ]);

  res.send(order);
});

app.listen(process.env.PORT || 3000, () => console.log(`server started`));
