package com.maitrikatta.api.sms;

import com.maitrikatta.api.orders.OrderUpdate;
import jakarta.annotation.PreDestroy;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/** Tells customers the two things worth a message: the food left, or the restaurant cancelled the order. */
@Component
class OrderTexts {

    private static final Logger log = LoggerFactory.getLogger(OrderTexts.class);

    private final SmsSender sms;
    private final ThreadPoolExecutor worker = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(200), task -> new Thread(task, "order-texts"),
            (task, pool) -> log.warn("Text messages are queueing for too long, so one was left out"));

    OrderTexts(SmsSender sms) {
        this.sms = sms;
    }

    /** After the commit, and on a thread of its own: staff never wait for the provider. */
    @TransactionalEventListener
    void onUpdate(OrderUpdate update) {
        if (sms.isOn()) {
            worker.execute(() -> send(update));
        }
    }

    private void send(OrderUpdate update) {
        try {
            sms.sendOrderUpdate(update.phone(), update.orderNumber(), switch (update.kind()) {
                case ON_ITS_WAY -> "is on its way";
                case CANCELLED -> "was cancelled";
            });
        } catch (RuntimeException e) {
            log.warn("A customer was not told about an order: {}", e.getClass().getSimpleName());
        }
    }

    @PreDestroy
    void stop() {
        worker.shutdown();
    }
}
