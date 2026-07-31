import { mockApi } from "./mockApi.js";


export const api = {


  login(email,password){

    return mockApi.login(
      email,
      password
    );

  },


  listTrades(query){

    return mockApi.listTrades(
      query
    );

  },


  createTrade(trade){

    return mockApi.createTrade(
      trade
    );

  },


  updateStatus(id,status){

    return mockApi.updateStatus(
      id,
      status
    );

  },


  deleteTrade(id){

    return mockApi.deleteTrade(
      id
    );

  },


  searchTrades(query){

    return mockApi.searchTrades(
      query
    );

  },


  runRecon(body){

    return mockApi.runRecon(
      body
    );

  },


  reconResults(jobId){

    return mockApi.reconResults(
      jobId
    );

  },


  audit(tradeRef){

    return mockApi.audit(
      tradeRef
    );

  }

};