import express from 'express';
import { Prisma, PrismaClient } from '@prisma/client';
import { create } from 'superstruct';
import { assert } from 'superstruct';
import cors from 'cors';
import {
  CreateProduct,
  CreaterUser,
  CreateOrder,
  PatchProduct,
  PatchUser,
  PatchOrder,
  SaveProduct,
} from './struct.js';
import { PORT } from './constants.js';

const app = express();
app.use(cors());
app.use(express.json());

const prisma = new PrismaClient();

function asyncHandler(handler) {
  return async function (req, res) {
    try {
      await handler(req, res);
    } catch (e) {
      console.log(e);
      console.log(e.name);
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
        res.sendStatus(404);
      } else if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        res.status(400).send({ message: e.message });
      } else if (e.name === 'StructError') {
        res.status(400).send({ message: e.message });
      } else {
        res.status(500).send({ message: e.message });
      }
    }
  };
}

//users
app.get(
  '/users',
  asyncHandler(async (req, res) => {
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
  }),
);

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

app.post(
  '/users',
  asyncHandler(async (req, res) => {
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
  }),
);

app.patch(
  '/users/:id',
  asyncHandler(async (req, res) => {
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
  }),
);

app.delete(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const user = await prisma.user.delete({
      where: { id },
    });
    res.send(user);
  }),
);

app.post(
  '/users/:id/save',
  asyncHandler(async (req, res) => {
    assert(req.body, SaveProduct);
    const { id: userId } = req.params;
    const { productId } = req.body;
    const data = prisma.user.update({
      where: { id: userId },
      data: {
        savedItems: {
          connect: {
            id: productId,
          },
        },
      },
      include: { savedItems: true },
    });
    res.status(200).send(data);
  }),
);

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

app.get(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const product = await prisma.product.findUniqueOrThrow({
      where: { id },
    });
    if (product) {
      res.send(product);
    } else {
      res.status(404).send('응 없어');
    }
  }),
);

app.post(
  '/products',
  asyncHandler(async (req, res) => {
    const data = req.body;
    assert(data, CreateProduct);

    const product = await prisma.product.create({
      data: data,
    });
    res.status(201).send(product);
  }),
);

app.patch(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    const data = req.body;
    assert(data, PatchProduct);
    const product = await prisma.product.update({
      where: { id: id },
      data: data,
    });
    console.log(product);
    res.send(product);
  }),
);

app.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    await prisma.product.delete({
      where: { id },
    });
    res.sendStatus(204);
  }),
);

//orders
app.get('/orders', async (req, res) => {
  const data = await prisma.order.findMany();
  res.send(data);
});

app.get(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const order = await prisma.order.findFirstOrThrow({
      where: { id },
      include: {
        orderItems: {
          include: { product: true },
        },
      },
    });
    let total = 0;
    order.orderItems.forEach((orderItem) => {
      total += orderItem.unitPrice * orderItem.quantity;
    });

    order.total = total;
    res.send(order);
  }),
);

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

app.patch(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    assert(req.body, PatchOrder);
    const { id } = req.params;
    const { status } = req.body;
    const data = await prisma.order.update({
      where: { id },
      data: { status },
    });
    res.send(data);
  }),
);

app.delete(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    await prisma.order.delete({
      where: { id },
    });
    res.status(204);
  }),
);

app.listen(PORT || 3000, () => console.log(`server started`));
