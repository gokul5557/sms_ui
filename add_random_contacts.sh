#!/bin/bash

COOKIE="smtoken=3417a3f3d02004035175b9f5d19e1212842a8ec0; smremember=c29kaXVt.URTSr4kaniV9dylFRTQ-06xIIgCV-JHI.tLFIdvbG-pP_p7jFrrSUJ9cc1DHbGVqQ9TKCMWS5kqblvDHe9sk8wKPMqzT3K86MBIaUBCN5dYKSTYoavA7WMixIxOgpb8g3inmNnCO6QufHgNVthD1R9qmRXmmLUDg9QUJIAOY-9O4MqvzIRZxbUSJKVr33YOqfQu__B2P_iDdQRYwX3a76zQA; system_user=no; user_lang=en; sid=04294ac4ef2e37880b783f38f9524b1a8c2e27aeb5d8966d8da10413; full_name=gokul; user_id=gokul%40sagasoft.io"

for i in {1..30}
do
  NAME="User_$RANDOM"
  PHONE="+91822044$(printf "%04d" $RANDOM)"
  EMAIL="user_$i@example.com"
  
  echo "Adding $NAME..."
  
  curl 'http://localhost:5174/api/method/sms.sms.contact.api.add_contact' \
    -H 'Content-Type: application/json' \
    -b "$COOKIE" \
    --data-raw "{\"contact_person_name\":\"$NAME\",\"phone_number\":\"$PHONE\",\"contact_email\":\"$EMAIL\"}" \
    --silent --output /dev/null
    
  sleep 0.1
done

echo "Done! 30 contacts added."
