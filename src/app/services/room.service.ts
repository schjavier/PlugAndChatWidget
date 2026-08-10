import { inject, Service } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { RoomRequest } from '../interfaces/room-request';
import { RoomResponse } from '../interfaces/room-response';
import { MessageResponse } from '../interfaces/message-response';

@Service()
export class RoomService {
  apiUrl: string = 'http://localhost:8080/rooms';
  httpClient = inject(HttpClient);

  public createRoom(tenantId : string, roomRequest : RoomRequest){
    const headers = new HttpHeaders({'X-Tenant-ID': tenantId});
    return this.httpClient.post<RoomResponse>(this.apiUrl, roomRequest, { headers })
  }

  public getMsgByRoom(roomId:string,token:string ){
    const headers = new HttpHeaders({'Authorization': `Bearer ${token}`});
    return this.httpClient.get<MessageResponse[]>(this.apiUrl+'/'+roomId+'/messages', {headers});
  }


}
