package com.dineease.audit;

import com.dineease.auth.AuthUser;
import com.dineease.auth.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditLogRepository logs;
    private final TransactionTemplate newTransaction;

    public AuditService(AuditLogRepository logs, PlatformTransactionManager transactionManager) {
        this.logs = logs;
        this.newTransaction = new TransactionTemplate(transactionManager);
        this.newTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public void record(String action, String entityType, Long entityId) {
        record(currentUserId(), action, entityType, entityId, null);
    }

    public void record(String action, String entityType, Long entityId, Map<String, Object> details) {
        record(currentUserId(), action, entityType, entityId, details);
    }

    public void record(Long userId, String action, String entityType, Long entityId, Map<String, Object> details) {
        AuditLog entry = new AuditLog(userId, action, entityType, entityId, details, clientIp());
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    write(entry);
                }
            });
        } else {
            write(entry);
        }
    }

    private void write(AuditLog entry) {
        try {
            newTransaction.executeWithoutResult(status -> logs.save(entry));
            log.info("audit user={} action={} entity={}#{}", entry.getUserId(), entry.getAction(), entry.getEntityType(), entry.getEntityId());
        } catch (RuntimeException ex) {
            log.error("could not write audit entry {} for {}#{}", entry.getAction(), entry.getEntityType(), entry.getEntityId(), ex);
        }
    }

    private static Long currentUserId() {
        return CurrentUser.find().map(AuthUser::getId).orElse(null);
    }

    static String clientIp() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes)) {
            return null;
        }
        HttpServletRequest request = attributes.getRequest();
        String forwarded = request.getHeader("X-Forwarded-For");
        String ip = forwarded != null && !forwarded.isBlank() ? forwarded.split(",")[0].trim() : request.getRemoteAddr();
        return ip != null && ip.length() > 45 ? ip.substring(0, 45) : ip;
    }
}
