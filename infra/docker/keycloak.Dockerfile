FROM quay.io/keycloak/keycloak:26.1

COPY infra/dev-local/keycloak/erp-local-realm.json /opt/keycloak/data/import/erp-local-realm.json

ENTRYPOINT ["/opt/keycloak/bin/kc.sh"]
CMD ["start-dev", "--import-realm", "--proxy-headers=xforwarded", "--hostname-strict=false"]
