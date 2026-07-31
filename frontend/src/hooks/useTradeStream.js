import {
  useEffect,
  useState
} from "react";


export function useTradeStream(){


  const [trades,setTrades] =
    useState([]);


  const [isConnected,setIsConnected] =
    useState(false);



  useEffect(()=>{


    setIsConnected(true);



    const timer =
      setInterval(()=>{


        const trade = {

          id:
            Date.now(),

          tradeRef:
            "LIVE-" + Date.now(),

          instrument:
            [
              "AAPL",
              "MSFT",
              "NVDA",
              "TSLA"
            ][
              Math.floor(
                Math.random() * 4
              )
            ],


          quantity:
            Math.floor(
              Math.random() * 100
            ) + 1,


          price:
            Math.floor(
              Math.random() * 500
            ) + 1,


          status:
            "MATCHED"

        };



        setTrades(
          previous => [
            trade,
            ...previous
          ].slice(0,50)
        );


      },3000);





    return ()=>{


      clearInterval(timer);


      setIsConnected(false);


    };


  },[]);





  return {

    trades,

    isConnected

  };

}