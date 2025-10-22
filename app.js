import express from 'express';
import { PrismaClient } from '@prisma/client';

const app = express();
app.use(express.json());

const prisma = new PrismaClient();

//users
app.get('/users', async (req, res) => {
  const users = await prisma.user.findMany();
  console.log(users);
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
  console.log(data);
  const user = await prisma.user.create({
    data, //쇼트핸드
  });
  res.status(201).send(user);
});

app.patch('/users/:id', async (req, res) => {
  const { id } = req.params;
  //const id = req.params.id
  const data = req.body;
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

app.listen(process.env.PORT || 3000, () => console.log(`server started`));
