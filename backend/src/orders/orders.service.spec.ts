import { BadRequestException } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Logger } from 'nestjs-pino';
import { Types } from 'mongoose';
import { OrdersService } from './orders.service';
import { Order } from './schemas/order.schema';
import { User } from '../auth/schemas/user.schema';
import { Product } from '../products/schemas/product.schema';
import { CreateOrderDto } from './dto/create-order.dto';

/** DI wiring + "price check happens before anything is saved". */
describe('OrdersService.create (server-side pricing)', () => {
  const productId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();

  const lean = <T>(value: T) => ({
    select: jest.fn().mockReturnThis(),
    lean: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(value),
  });

  const saved: any[] = [];
  function OrderModelMock(this: any, doc: any) {
    Object.assign(this, doc);
    this._id = new Types.ObjectId();
    this.save = jest.fn().mockImplementation(async () => {
      saved.push(doc);
      return this;
    });
  }

  let service: OrdersService;

  beforeEach(async () => {
    saved.length = 0;
    const moduleRef = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: Logger, useValue: { log: jest.fn(), error: jest.fn() } },
        { provide: getModelToken(Order.name), useValue: OrderModelMock },
        {
          provide: getModelToken(User.name),
          useValue: { findById: jest.fn(() => lean({ isVerified: false })) },
        },
        {
          provide: getModelToken(Product.name),
          useValue: {
            find: jest.fn(() =>
              lean([
                {
                  _id: new Types.ObjectId(productId),
                  name: 'GXN Armor Whey',
                  price: 5999,
                  offerPrice: 3300,
                  trainerPrice: 3000,
                  inStock: true,
                  isActive: true,
                  images: ['img.jpg'],
                },
              ]),
            ),
          },
        },
        // db undefined -> supportsTransactions() = false -> plain save path
        { provide: getConnectionToken(), useValue: {} },
      ],
    }).compile();
    service = moduleRef.get(OrdersService);
  });

  const dto = (price: number, offerPrice: number | undefined, total: number) =>
    ({
      items: [{ product: productId, name: 'whatever', quantity: 1, price, offerPrice }],
      shippingAddress: {
        fullName: 'Test', phone: '9000000000', address: '1 St', city: 'Kochi', state: 'Kerala', pincode: '682001',
      },
      subtotal: total,
      shippingCost: 0,
      total,
      paymentMethod: 'upi',
      upiPaymentDetails: { transactionId: 'UTR1', referenceNo: 'R1' },
    }) as CreateOrderDto;

  it('saves an order priced from the catalogue', async () => {
    await service.create(dto(5999, 3300, 3300), userId);

    expect(saved).toHaveLength(1);
    expect(saved[0].total).toBe(3300);
    expect(saved[0].items[0].name).toBe('GXN Armor Whey');
    expect(saved[0].paymentStatus).toBe('pending');
  });

  it('rejects a Rs.1 order before saving anything', async () => {
    await expect(service.create(dto(1, 1, 1), userId)).rejects.toBeInstanceOf(BadRequestException);
    expect(saved).toHaveLength(0);
  });

  it('does not give trainer price to an unverified user', async () => {
    await expect(service.create(dto(3000, undefined, 3000), userId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(saved).toHaveLength(0);
  });
});
