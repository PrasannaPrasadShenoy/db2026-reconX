import React, {
  memo,
  useMemo,
  useCallback
} from "react";


import {
  useTradeStream
} from "@hooks/useTradeStream.js";



const TradeRow = memo(
  function TradeRow({
    trade,
    onSelect
  }) {


    return (

      <tr
        onClick={
          () =>
            onSelect(trade)
        }
      >

        <td>
          {
            trade.tradeRef
          }
        </td>


        <td>
          {
            trade.instrument
          }
        </td>


        <td>
          {
            trade.quantity
          }
        </td>


        <td>
          $
          {
            trade.price
          }
        </td>


        <td>
          {
            trade.status
          }
        </td>


      </tr>

    );


  }
);






export default function Dashboard(){



  const {
    trades,
    isConnected
  } =
    useTradeStream();






  const portfolioValue =
    useMemo(
      ()=>{


        return trades.reduce(

          (
            total,
            trade
          ) => {


            return (
              total +
              (
                trade.quantity *
                trade.price
              )
            );


          },

          0

        );


      },

      [
        trades
      ]

    );







  const pnl =
    useMemo(
      ()=>{


        return trades.reduce(

          (
            total,
            trade
          )=>{


            const value =
              trade.quantity *
              trade.price;



            if(
              trade.status ===
              "MATCHED"
            ){

              return (
                total +
                value *
                0.05
              );

            }



            return total;


          },

          0

        );


      },

      [
        trades
      ]

    );






  const handleSelect =
    useCallback(
      (trade)=>{


        console.log(
          "Selected trade:",
          trade
        );


      },

      []

    );






  return (

    <div className="dashboard">


      <h1>
        ReconX Dashboard
      </h1>




      <div className="summary-cards">


        <div className="card">

          <h3>
            Connection
          </h3>


          <p>

            {
              isConnected
              ?
              "LIVE"
              :
              "DISCONNECTED"
            }

          </p>

        </div>





        <div className="card">

          <h3>
            Portfolio Value
          </h3>


          <p>

            $
            {
              portfolioValue
                .toFixed(2)
            }

          </p>

        </div>





        <div className="card">

          <h3>
            P&amp;L
          </h3>


          <p>

            $
            {
              pnl
                .toFixed(2)
            }

          </p>

        </div>


      </div>






      <h2>
        Live Trades
      </h2>





      <table
        className="trade-table"
      >

        <thead>

          <tr>

            <th>
              Reference
            </th>


            <th>
              Instrument
            </th>


            <th>
              Quantity
            </th>


            <th>
              Price
            </th>


            <th>
              Status
            </th>


          </tr>

        </thead>





        <tbody>


          {
            trades.map(
              trade => (

                <TradeRow

                  key={
                    trade.id
                  }

                  trade={
                    trade
                  }

                  onSelect={
                    handleSelect
                  }

                />

              )
            )
          }


        </tbody>


      </table>



    </div>

  );

}