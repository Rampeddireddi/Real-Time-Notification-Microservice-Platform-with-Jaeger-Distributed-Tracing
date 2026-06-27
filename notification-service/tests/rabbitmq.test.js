const rabbitmq = require('../src/rabbitmq');
const amqp = require('amqplib');

jest.mock('amqplib');

describe('RabbitMQ Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should connect to queue and assert it', async () => {
    const mockChannel = {
      assertQueue: jest.fn().mockResolvedValue(),
    };
    amqp.connect.mockResolvedValue({
      createChannel: jest.fn().mockResolvedValue(mockChannel)
    });

    await rabbitmq.connectQueue();
    expect(amqp.connect).toHaveBeenCalled();
    expect(mockChannel.assertQueue).toHaveBeenCalledWith('notifications_queue', { durable: true });
  });

  it('should throw error on connect failure', async () => {
    amqp.connect.mockRejectedValue(new Error('Connection failed'));
    await expect(rabbitmq.connectQueue()).rejects.toThrow('Connection failed');
  });

  it('should publish notification successfully', async () => {
    const mockChannel = {
      assertQueue: jest.fn().mockResolvedValue(),
      sendToQueue: jest.fn()
    };
    amqp.connect.mockResolvedValue({
      createChannel: jest.fn().mockResolvedValue(mockChannel)
    });

    await rabbitmq.connectQueue();
    await rabbitmq.publishNotification('123', { id: 1, message: 'Hello' });

    expect(mockChannel.sendToQueue).toHaveBeenCalled();
  });
});
